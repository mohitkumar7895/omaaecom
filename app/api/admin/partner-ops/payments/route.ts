import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const [payments]: any = await pool.query(`
      SELECT jp.*, ji.invoice_number, b.order_id, b.customer_name, p.full_name AS partner_name, p.partner_code
      FROM job_payments jp
      JOIN job_invoices ji ON ji.id = jp.invoice_id
      JOIN bookings b ON b.id = jp.booking_id
      JOIN partners p ON p.id = jp.partner_id
      ORDER BY jp.id DESC LIMIT 100
    `);
    return NextResponse.json({ success: true, payments: payments || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const { payment_id, status, admin_notes } = await req.json();
    const st = String(status || "").toUpperCase();
    if (!payment_id || !["VERIFIED", "DISPUTED", "PENDING"].includes(st)) {
      return NextResponse.json({ success: false, error: "payment_id and valid status required" }, { status: 400 });
    }

    await pool.query(
      `UPDATE job_payments SET admin_verification_status = ?, verified_by_admin_id = ?, verified_at = NOW(), admin_notes = ?
       WHERE id = ?`,
      [st, auth.admin.adminId, admin_notes || null, Number(payment_id)]
    );

    await writeAuditLog({
      actorType: "SUPER_ADMIN",
      actorId: auth.admin.adminId,
      action: `PAYMENT_${st}`,
      entityType: "job_payment",
      entityId: payment_id,
      newValues: { status: st, admin_notes },
      req,
    });

    return NextResponse.json({ success: true, status: st });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
