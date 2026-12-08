import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { signPartnerToken } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanMobile = String(body?.mobile || "").replace(/\D/g, "").slice(-10);
    const otp = String(body?.otp || "").trim();

    if (cleanMobile.length !== 10 || otp.length < 4) {
      return NextResponse.json({ success: false, error: "Mobile number and OTP are required." }, { status: 400 });
    }

    const [otpRows]: any = await pool.query(
      `SELECT id FROM partner_login_otps
       WHERE mobile = ? AND otp_code = ? AND is_used = 0 AND expires_at >= NOW()
       ORDER BY id DESC LIMIT 1`,
      [cleanMobile, otp]
    );

    if (!otpRows || otpRows.length === 0) {
      return NextResponse.json({ success: false, error: "Invalid or expired OTP." }, { status: 401 });
    }

    await pool.query(`UPDATE partner_login_otps SET is_used = 1 WHERE id = ?`, [otpRows[0].id]);

    const [partners]: any = await pool.query(
      `SELECT id, partner_code, full_name, mobile, email, profile_photo_url, address, service_area,
              kyc_status, is_active, is_available, wallet_balance, rating_avg
       FROM partners WHERE mobile = ? LIMIT 1`,
      [cleanMobile]
    );

    if (!partners || partners.length === 0) {
      return NextResponse.json({ success: false, error: "Partner account not found." }, { status: 404 });
    }

    const partner = partners[0];
    const token = signPartnerToken({ partnerId: Number(partner.id), mobile: cleanMobile });

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: Number(partner.id),
      action: "PARTNER_LOGIN",
      entityType: "partner",
      entityId: partner.id,
      req,
    });

    const res = NextResponse.json({
      success: true,
      token,
      partner: {
        ...partner,
        is_active: Boolean(partner.is_active),
        is_available: Boolean(partner.is_available),
        wallet_balance: Number(partner.wallet_balance || 0),
        rating_avg: Number(partner.rating_avg || 5),
      },
    });
    res.cookies.set("partner_token", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error: any) {
    console.error("[POST /api/partner/auth/verify-otp]", error);
    return NextResponse.json({ success: false, error: error.message || "OTP verification failed" }, { status: 500 });
  }
}
