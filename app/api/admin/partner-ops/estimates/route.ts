import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import { createPartnerNotification, writeAuditLog } from "@/lib/partner/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const [estimates]: any = await pool.query(`
      SELECT e.*, b.order_id, b.customer_name, b.mobile AS customer_mobile, b.category,
             p.full_name AS partner_name, p.partner_code
      FROM job_estimates e
      JOIN bookings b ON b.id = e.booking_id
      JOIN partners p ON p.id = e.partner_id
      ORDER BY e.id DESC LIMIT 100
    `);

    const [items]: any = await pool.query(`SELECT * FROM job_estimate_items ORDER BY id ASC`);
    const itemsByEstimate: Record<number, any[]> = {};
    for (const it of items || []) {
      const eid = Number(it.estimate_id);
      if (!itemsByEstimate[eid]) itemsByEstimate[eid] = [];
      itemsByEstimate[eid].push(it);
    }

    return NextResponse.json({
      success: true,
      estimates: (estimates || []).map((e: any) => ({
        ...e,
        total_amount: Number(e.total_amount || 0),
        items: itemsByEstimate[Number(e.id)] || [],
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const { estimate_id, decision, customer_approval_note, rejection_reason } = await req.json();
    const eid = Number(estimate_id);
    const dec = String(decision || "").toUpperCase();
    if (!Number.isFinite(eid) || !["APPROVED", "REJECTED"].includes(dec)) {
      return NextResponse.json({ success: false, error: "estimate_id and decision (APPROVED|REJECTED) required" }, { status: 400 });
    }

    const [rows]: any = await pool.query(
      `SELECT e.*, b.order_id FROM job_estimates e JOIN bookings b ON b.id = e.booking_id WHERE e.id = ? LIMIT 1`,
      [eid]
    );
    if (!rows?.[0]) {
      return NextResponse.json({ success: false, error: "Estimate not found" }, { status: 404 });
    }
    const est = rows[0];

    if (dec === "APPROVED") {
      await pool.query(
        `UPDATE job_estimates SET status = 'APPROVED', approved_by_admin_id = ?, approved_at = NOW(), customer_approval_note = ? WHERE id = ?`,
        [auth.admin.adminId, customer_approval_note || "Customer approved via Admin", eid]
      );
      await pool.query(
        `UPDATE bookings SET job_status = 'ESTIMATE_APPROVED', total = ? WHERE id = ?`,
        [Math.round(Number(est.total_amount)), est.booking_id]
      );
      await createPartnerNotification({
        partnerId: Number(est.partner_id),
        bookingId: Number(est.booking_id),
        category: "ESTIMATE_APPROVED",
        title: `Estimate Approved for Order #${est.order_id}`,
        body: `Customer approved ₹${Number(est.total_amount).toFixed(2)}. You can now Start Work.`,
      });
    } else {
      await pool.query(
        `UPDATE job_estimates SET status = 'REJECTED', rejection_reason = ? WHERE id = ?`,
        [rejection_reason || "Customer requested revision", eid]
      );
      await pool.query(`UPDATE bookings SET job_status = 'DIAGNOSIS_DONE' WHERE id = ?`, [est.booking_id]);
    }

    await writeAuditLog({
      actorType: "SUPER_ADMIN",
      actorId: auth.admin.adminId,
      action: `ESTIMATE_${dec}`,
      entityType: "job_estimate",
      entityId: eid,
      newValues: { booking_id: est.booking_id, decision: dec, customer_approval_note, rejection_reason },
      req,
    });

    return NextResponse.json({ success: true, decision: dec });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
