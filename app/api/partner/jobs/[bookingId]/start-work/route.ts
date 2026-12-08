import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

/**
 * STRICT RULE: Work CANNOT start until Admin confirms Customer Approval of the Estimate.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ bookingId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { bookingId } = await context.params;
  const bId = Number(bookingId);

  const [rows]: any = await pool.query(
    `SELECT id, job_status FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
    [bId, auth.partner.partnerId]
  );
  if (!rows?.[0]) {
    return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
  }

  if (rows[0].job_status !== "ESTIMATE_APPROVED") {
    return NextResponse.json(
      {
        success: false,
        code: "WORKFLOW_GATE_BLOCKED",
        required_state: "ESTIMATE_APPROVED",
        error: "Work cannot start until Super Admin approves the estimate after customer confirmation.",
      },
      { status: 409 }
    );
  }

  await pool.query(
    `UPDATE bookings SET job_status = 'WORK_IN_PROGRESS', work_started_at = NOW() WHERE id = ?`,
    [bId]
  );

  await writeAuditLog({
    actorType: "PARTNER",
    actorId: auth.partner.partnerId,
    action: "WORK_STARTED",
    entityType: "booking",
    entityId: bId,
    req,
  });

  return NextResponse.json({
    success: true,
    job_status: "WORK_IN_PROGRESS",
    message: "Work started! Upload after-service photos and completion notes when finished.",
  });
}
