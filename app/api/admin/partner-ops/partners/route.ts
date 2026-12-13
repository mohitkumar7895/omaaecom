import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import { applyWalletTransaction } from "@/lib/partner/finance";
import { createPartnerNotification, writeAuditLog } from "@/lib/partner/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const [partners]: any = await pool.query(`
      SELECT p.*,
        GROUP_CONCAT(DISTINCT c.title SEPARATOR ', ') AS category_names
      FROM partners p
      LEFT JOIN partner_categories pc ON pc.partner_id = p.id
      LEFT JOIN categories c ON c.id = pc.category_id
      GROUP BY p.id
      ORDER BY p.id DESC LIMIT 200
    `);

    const [docs]: any = await pool.query(`SELECT * FROM partner_documents ORDER BY id DESC`);
    const docsByPartner: Record<number, any[]> = {};
    for (const d of docs || []) {
      const pid = Number(d.partner_id);
      if (!docsByPartner[pid]) docsByPartner[pid] = [];
      docsByPartner[pid].push(d);
    }

    return NextResponse.json({
      success: true,
      partners: (partners || []).map((p: any) => ({
        ...p,
        is_active: Boolean(p.is_active),
        is_available: Boolean(p.is_available),
        wallet_balance: Number(p.wallet_balance || 0),
        documents: docsByPartner[Number(p.id)] || [],
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const { action, partner_id } = body;

    if (action === "BROADCAST_ANNOUNCEMENT") {
      const { title, message } = body;
      if (!title || !message) {
        return NextResponse.json({ success: false, error: "Title and message required" }, { status: 400 });
      }
      const [activePartners]: any = await pool.query(`SELECT id FROM partners WHERE is_active = 1`);
      for (const p of activePartners || []) {
        await createPartnerNotification({
          partnerId: Number(p.id),
          category: "ADMIN_ANNOUNCEMENT",
          title,
          body: message,
        });
      }
      await writeAuditLog({
        actorType: "SUPER_ADMIN",
        actorId: auth.admin.adminId,
        action: "ADMIN_ANNOUNCEMENT_BROADCAST",
        entityType: "announcement",
        entityId: Date.now(),
        newValues: { title, recipients: (activePartners || []).length },
        req,
      });
      return NextResponse.json({ success: true, recipients: (activePartners || []).length });
    }

    const pid = Number(partner_id);
    if (!Number.isFinite(pid) || pid <= 0) {
      return NextResponse.json({ success: false, error: "Valid partner_id is required" }, { status: 400 });
    }

    if (action === "UPDATE_SERVICE_AREA") {
      const area = String(body.service_area || "").trim();
      if (!area) {
        return NextResponse.json({ success: false, error: "Location / Hub name is required" }, { status: 400 });
      }
      await pool.query(`UPDATE partners SET service_area = ? WHERE id = ?`, [area, pid]);
      await writeAuditLog({
        actorType: "SUPER_ADMIN",
        actorId: auth.admin.adminId,
        action: "PARTNER_SERVICE_AREA_UPDATED",
        entityType: "partner",
        entityId: pid,
        newValues: { service_area: area },
        req,
      });
      return NextResponse.json({ success: true, message: `Partner Location/Hub updated to ${area}` });
    }

    if (action === "KYC_DECISION") {
      const status = String(body.kyc_status || "").toUpperCase();
      if (!["APPROVED", "REJECTED", "SUSPENDED", "UNDER_REVIEW"].includes(status)) {
        return NextResponse.json({ success: false, error: "Invalid kyc_status" }, { status: 400 });
      }
      const isActive = status === "APPROVED" ? 1 : 0;
      await pool.query(
        `UPDATE partners
         SET kyc_status = ?, is_active = ?, kyc_rejection_reason = ?, verified_by_admin_id = ?, verified_at = NOW()
         WHERE id = ?`,
        [status, isActive, body.reason || null, auth.admin.adminId, pid]
      );
      if (status === "APPROVED") {
        await pool.query(
          `UPDATE partner_documents SET status = 'APPROVED', verified_by_admin_id = ?, verified_at = NOW() WHERE partner_id = ?`,
          [auth.admin.adminId, pid]
        );
      }
      await writeAuditLog({
        actorType: "SUPER_ADMIN",
        actorId: auth.admin.adminId,
        action: `PARTNER_KYC_${status}`,
        entityType: "partner",
        entityId: pid,
        newValues: { kyc_status: status, is_active: Boolean(isActive), reason: body.reason || null },
        req,
      });
      return NextResponse.json({ success: true, message: `Partner KYC updated to ${status}` });
    }

    if (action === "WALLET_ADJUST") {
      const txnType = String(body.txn_type || "RECHARGE").toUpperCase();
      const amount = Number(body.amount || 0);
      if (amount <= 0) {
        return NextResponse.json({ success: false, error: "Amount must be greater than 0" }, { status: 400 });
      }
      const isCredit = ["RECHARGE", "REFUND", "ADJUSTMENT_CREDIT"].includes(txnType);
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const res = await applyWalletTransaction(conn, {
          partnerId: pid,
          txnType: txnType as any,
          direction: isCredit ? "CREDIT" : "DEBIT",
          amount,
          description: body.description || `Admin ${txnType}`,
          referenceId: body.reference_id || `ADM-${Date.now()}`,
          createdByAdminId: auth.admin.adminId,
          enforceBalancePolicy: false,
        });
        await conn.commit();

        await writeAuditLog({
          actorType: "SUPER_ADMIN",
          actorId: auth.admin.adminId,
          action: `ADMIN_WALLET_${txnType}`,
          entityType: "partner",
          entityId: pid,
          newValues: { amount, balanceAfter: res.balanceAfter, description: body.description },
          req,
        });
        return NextResponse.json({ success: true, wallet_balance: res.balanceAfter });
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }

    return NextResponse.json({ success: false, error: "Unsupported action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
