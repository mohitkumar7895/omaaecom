import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { dispatchLeadWave } from "@/lib/partner/dispatch";
import { writeAuditLog } from "@/lib/partner/audit";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ dispatchId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { dispatchId } = await context.params;
  const dispId = Number(dispatchId);
  const body = await req.json().catch(() => ({}));
  const reason = String(body?.reason || "Partner declined").slice(0, 240);

  try {
    const [rows]: any = await pool.query(
      `SELECT * FROM lead_dispatches WHERE id = ? AND partner_id = ? LIMIT 1`,
      [dispId, auth.partner.partnerId]
    );
    if (!rows || rows.length === 0) {
      return NextResponse.json({ success: false, error: "Lead dispatch not found" }, { status: 404 });
    }
    const dispatch = rows[0];
    if (dispatch.status !== "PENDING") {
      return NextResponse.json(
        { success: false, error: `Lead already processed (${dispatch.status})` },
        { status: 409 }
      );
    }

    await pool.query(
      `UPDATE lead_dispatches SET status = 'REJECTED', rejection_reason = ?, responded_at = NOW() WHERE id = ?`,
      [reason, dispId]
    );

    // Check if any PENDING dispatches remain for this booking; if none, auto-dispatch next eligible wave
    const [[remaining]]: any = await pool.query(
      `SELECT COUNT(*) AS cnt FROM lead_dispatches WHERE booking_id = ? AND status = 'PENDING' AND expires_at > NOW()`,
      [dispatch.booking_id]
    );

    let escalated = false;
    if (Number(remaining?.cnt || 0) === 0) {
      const nextWave = await dispatchLeadWave(Number(dispatch.booking_id)).catch(() => ({ dispatchedCount: 0 }));
      escalated = nextWave.dispatchedCount > 0;
    }

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: "LEAD_REJECTED",
      entityType: "booking",
      entityId: dispatch.booking_id,
      newValues: { dispatch_id: dispId, reason, escalated },
      req,
    });

    return NextResponse.json({ success: true, message: "Lead rejected.", escalated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
