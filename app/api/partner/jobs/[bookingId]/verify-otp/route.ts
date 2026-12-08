import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { createPartnerNotification, writeAuditLog } from "@/lib/partner/audit";

/**
 * ADMIN OTP VERIFICATION (SRS Section 11)
 * - Linked to Booking ID + Partner ID
 * - One-Time Use, Admin-configured Expiry
 * - Opens Job ONLY on valid OTP after SELFIE_VERIFIED
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ bookingId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { bookingId } = await context.params;
  const bId = Number(bookingId);
  const body = await req.json().catch(() => ({}));
  const enteredOtp = String(body?.otp || "").trim();

  if (!enteredOtp) {
    return NextResponse.json({ success: false, error: "OTP is required." }, { status: 400 });
  }

  const [bRows]: any = await pool.query(
    `SELECT id, order_id, job_status FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
    [bId, auth.partner.partnerId]
  );
  if (!bRows?.[0]) {
    return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
  }
  if (bRows[0].job_status !== "SELFIE_VERIFIED") {
    return NextResponse.json(
      {
        success: false,
        code: "WORKFLOW_GATE_BLOCKED",
        required_state: "SELFIE_VERIFIED",
        error: "Selfie verification must be completed before entering Admin OTP.",
      },
      { status: 409 }
    );
  }

  const [otpRows]: any = await pool.query(
    `SELECT * FROM job_otps
     WHERE booking_id = ? AND partner_id = ? AND is_used = 0
     ORDER BY id DESC LIMIT 1`,
    [bId, auth.partner.partnerId]
  );
  if (!otpRows?.[0]) {
    return NextResponse.json(
      { success: false, error: "No active Admin OTP found for this job. Ask Super Admin to generate one." },
      { status: 404 }
    );
  }

  const otpRec = otpRows[0];
  if (new Date(otpRec.expires_at).getTime() <= Date.now()) {
    return NextResponse.json(
      { success: false, code: "OTP_EXPIRED", error: "This OTP has expired. Request a fresh OTP from Admin." },
      { status: 410 }
    );
  }

  const valid = await bcrypt.compare(enteredOtp, otpRec.otp_hash);
  if (!valid) {
    await pool.query(`UPDATE job_otps SET attempts = attempts + 1 WHERE id = ?`, [otpRec.id]);
    return NextResponse.json({ success: false, error: "Invalid OTP. Please check with OMAA Admin." }, { status: 401 });
  }

  await pool.query(`UPDATE job_otps SET is_used = 1, used_at = NOW() WHERE id = ?`, [otpRec.id]);
  await pool.query(
    `UPDATE bookings SET job_status = 'OTP_VERIFIED', otp_verified_at = NOW() WHERE id = ?`,
    [bId]
  );

  await createPartnerNotification({
    partnerId: auth.partner.partnerId,
    bookingId: bId,
    category: "OTP_VERIFICATION",
    title: `Job #${bRows[0].order_id} Opened`,
    body: "Admin OTP verified. You can now record diagnosis, upload before-service photos, and generate the estimate.",
  });

  await writeAuditLog({
    actorType: "PARTNER",
    actorId: auth.partner.partnerId,
    action: "JOB_OTP_VERIFIED",
    entityType: "booking",
    entityId: bId,
    newValues: { otp_id: otpRec.id },
    req,
  });

  return NextResponse.json({
    success: true,
    job_status: "OTP_VERIFIED",
    message: "OTP verified! Job is now open for diagnosis and estimate generation.",
  });
}
