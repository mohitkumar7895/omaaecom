import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

/**
 * STRICT RULE: Partner cannot request OTP until Selfie Verification has PASSED.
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
    `SELECT id, order_id, job_status FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
    [bId, auth.partner.partnerId]
  );
  if (!rows?.[0]) {
    return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
  }

  if (rows[0].job_status !== "SELFIE_VERIFIED") {
    return NextResponse.json(
      {
        success: false,
        code: "WORKFLOW_GATE_BLOCKED",
        required_state: "SELFIE_VERIFIED",
        error: "Live selfie, GPS, and face verification must pass before requesting Admin OTP.",
      },
      { status: 409 }
    );
  }

  await writeAuditLog({
    actorType: "PARTNER",
    actorId: auth.partner.partnerId,
    action: "PARTNER_REQUESTED_ADMIN_OTP",
    entityType: "booking",
    entityId: bId,
    newValues: { order_id: rows[0].order_id },
    req,
  });

  return NextResponse.json({
    success: true,
    message: "OTP request sent to OMAA Super Admin. Please contact Admin to receive your one-time Job OTP.",
  });
}
