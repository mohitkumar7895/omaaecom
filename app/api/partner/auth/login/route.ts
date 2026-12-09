import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { signPartnerToken } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

/**
 * PARTNER LOGIN WITH MOBILE NUMBER OR EMAIL + PASSWORD
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawMobile = String(body?.mobile || "").replace(/\D/g, "").slice(-10);
    const rawEmail = String(body?.email || "").trim().toLowerCase();
    const identifier = String(body?.identifier || "").trim();
    const password = String(body?.password || "");

    const loginMobile = rawMobile || (/^\d{10}$/.test(identifier.replace(/\D/g, "")) ? identifier.replace(/\D/g, "").slice(-10) : "");
    const loginEmail = rawEmail || (identifier.includes("@") ? identifier.toLowerCase() : "");

    if ((!loginMobile && !loginEmail) || !password) {
      return NextResponse.json(
        { success: false, error: "Mobile number (or email) and password are required." },
        { status: 400 }
      );
    }

    const [partners]: any = loginMobile
      ? await pool.query(`SELECT * FROM partners WHERE mobile = ? LIMIT 1`, [loginMobile])
      : await pool.query(`SELECT * FROM partners WHERE LOWER(email) = ? LIMIT 1`, [loginEmail]);

    if (!partners || partners.length === 0) {
      return NextResponse.json(
        { success: false, error: "No partner account found. Please register first." },
        { status: 401 }
      );
    }

    const partner = partners[0];
    if (!partner.password_hash) {
      return NextResponse.json(
        { success: false, error: "Password not set for this partner. Contact OMAA Admin." },
        { status: 401 }
      );
    }

    const isValid = await bcrypt.compare(password, partner.password_hash);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "Incorrect mobile/email or password." },
        { status: 401 }
      );
    }

    const token = signPartnerToken({ partnerId: Number(partner.id), mobile: partner.mobile });

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: Number(partner.id),
      action: "PARTNER_PASSWORD_LOGIN",
      entityType: "partner",
      entityId: partner.id,
      req,
    });

    const safePartner = {
      id: Number(partner.id),
      partner_code: partner.partner_code,
      full_name: partner.full_name || partner.name,
      mobile: partner.mobile,
      email: partner.email,
      profile_photo_url: partner.profile_photo_url,
      address: partner.address,
      service_area: partner.service_area,
      kyc_status: partner.kyc_status,
      is_active: Boolean(partner.is_active),
      is_available: Boolean(partner.is_available),
      wallet_balance: Number(partner.wallet_balance || 0),
      rating_avg: Number(partner.rating_avg || 5),
    };

    const res = NextResponse.json({
      success: true,
      token,
      partner: safePartner,
    });
    res.cookies.set("partner_token", token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (error: any) {
    console.error("[POST /api/partner/auth/login]", error);
    return NextResponse.json(
      { success: false, error: error.message || "Login failed" },
      { status: 500 }
    );
  }
}
