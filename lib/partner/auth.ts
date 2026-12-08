import jwt from "jsonwebtoken";
import { jwtVerify } from "jose";
import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";

const PARTNER_JWT_SECRET =
  process.env.PARTNER_JWT_SECRET ||
  process.env.JWT_SECRET ||
  "omaa_partner_2_0_dev_secret";

const ADMIN_JWT_SECRET =
  process.env.JWT_SECRET || "default_secret_please_change_in_env";

export interface PartnerAuthContext {
  partnerId: number;
  partnerCode: string;
  fullName: string;
  mobile: string;
  kycStatus: string;
  isActive: boolean;
  isAvailable: boolean;
  walletBalance: number;
  profilePhotoUrl: string | null;
}

export interface AdminAuthContext {
  adminId: number;
  email: string;
  name: string;
  role: "SUPER_ADMIN" | "ADMIN";
}

export function signPartnerToken(payload: { partnerId: number; mobile: string }): string {
  return jwt.sign(
    { sub: String(payload.partnerId), partnerId: payload.partnerId, mobile: payload.mobile, type: "PARTNER" },
    PARTNER_JWT_SECRET,
    { expiresIn: "30d" }
  );
}

export function extractBearerToken(req: NextRequest): string | null {
  const auth = req.headers.get("authorization") || "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  return null;
}

export async function requirePartner(
  req: NextRequest,
  options: { allowUnverified?: boolean } = {}
): Promise<{ partner: PartnerAuthContext } | { error: NextResponse }> {
  const token = extractBearerToken(req) || req.cookies.get("partner_token")?.value || null;
  if (!token) {
    return {
      error: NextResponse.json({ success: false, error: "Partner authentication required" }, { status: 401 }),
    };
  }

  let decoded: any;
  try {
    decoded = jwt.verify(token, PARTNER_JWT_SECRET);
  } catch {
    return {
      error: NextResponse.json({ success: false, error: "Invalid or expired partner token" }, { status: 401 }),
    };
  }

  const partnerId = Number(decoded?.partnerId || decoded?.sub);
  if (!Number.isFinite(partnerId) || partnerId <= 0) {
    return {
      error: NextResponse.json({ success: false, error: "Invalid partner token payload" }, { status: 401 }),
    };
  }

  const [rows]: any = await pool.query(
    `SELECT id, partner_code, full_name, mobile, kyc_status, is_active, is_available, wallet_balance, profile_photo_url
     FROM partners WHERE id = ? LIMIT 1`,
    [partnerId]
  );

  if (!rows || rows.length === 0) {
    return {
      error: NextResponse.json({ success: false, error: "Partner account not found" }, { status: 401 }),
    };
  }

  const row = rows[0];
  const partner: PartnerAuthContext = {
    partnerId: Number(row.id),
    partnerCode: row.partner_code,
    fullName: row.full_name,
    mobile: row.mobile,
    kycStatus: row.kyc_status,
    isActive: Boolean(row.is_active),
    isAvailable: Boolean(row.is_available),
    walletBalance: Number(row.wallet_balance || 0),
    profilePhotoUrl: row.profile_photo_url || null,
  };

  if (!options.allowUnverified && (partner.kycStatus !== "APPROVED" || !partner.isActive)) {
    return {
      error: NextResponse.json(
        {
          success: false,
          code: "PARTNER_NOT_VERIFIED",
          error: "Partner account is pending Admin KYC verification or inactive.",
          kyc_status: partner.kycStatus,
          is_active: partner.isActive,
        },
        { status: 403 }
      ),
    };
  }

  return { partner };
}

export async function requireAdmin(
  req: NextRequest
): Promise<{ admin: AdminAuthContext } | { error: NextResponse }> {
  const token = req.cookies.get("admin_token")?.value || extractBearerToken(req);
  if (!token) {
    return {
      error: NextResponse.json({ success: false, error: "Super Admin authentication required" }, { status: 401 }),
    };
  }

  try {
    const secret = new TextEncoder().encode(ADMIN_JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    const adminId = Number(payload.id || payload.adminId || payload.sub || 1);
    const email = String(payload.email || "admin@omaa.in");
    const name = String(payload.name || "Super Admin");
    return {
      admin: {
        adminId: Number.isFinite(adminId) ? adminId : 1,
        email,
        name,
        role: "SUPER_ADMIN",
      },
    };
  } catch {
    return {
      error: NextResponse.json({ success: false, error: "Invalid or expired admin session" }, { status: 401 }),
    };
  }
}
