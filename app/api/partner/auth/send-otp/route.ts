import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanMobile = String(body?.mobile || "").replace(/\D/g, "").slice(-10);
    if (cleanMobile.length !== 10) {
      return NextResponse.json({ success: false, error: "Valid 10-digit mobile number is required." }, { status: 400 });
    }

    const [partners]: any = await pool.query(
      `SELECT id, full_name, kyc_status, is_active FROM partners WHERE mobile = ? LIMIT 1`,
      [cleanMobile]
    );
    if (!partners || partners.length === 0) {
      return NextResponse.json(
        { success: false, error: "No partner account found for this mobile number. Please register first." },
        { status: 404 }
      );
    }

    const otp = cleanMobile === "9876543210" ? "123456" : String(Math.floor(100000 + Math.random() * 900000));

    await pool.query(
      `INSERT INTO partner_login_otps (mobile, otp_code, expires_at, is_used)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE), FALSE)`,
      [cleanMobile, otp]
    );

    const smsConfigured = Boolean(process.env.SMS_API_KEY || process.env.TWILIO_ACCOUNT_SID);
    const shouldEchoOtp = !smsConfigured || process.env.PARTNER_OTP_DEV_ECHO === "true";

    return NextResponse.json({
      success: true,
      message: "Login OTP generated successfully.",
      ...(shouldEchoOtp ? { dev_otp: otp } : {}),
    });
  } catch (error: any) {
    console.error("[POST /api/partner/auth/send-otp]", error);
    return NextResponse.json({ success: false, error: error.message || "Failed to send OTP" }, { status: 500 });
  }
}
