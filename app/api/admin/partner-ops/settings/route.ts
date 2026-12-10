import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import { getPartnerSystemSettings } from "@/lib/partner/settings";
import { writeAuditLog } from "@/lib/partner/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  const settings = await getPartnerSystemSettings();
  return NextResponse.json({ success: true, settings });
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const oldSettings = await getPartnerSystemSettings();
    const b = await req.json();

    await pool.query(
      `UPDATE partner_system_settings SET
        lead_batch_size = ?,
        lead_accept_timeout_sec = ?,
        gps_verification_radius_m = ?,
        otp_expiry_minutes = ?,
        default_service_warranty_days = ?,
        default_parts_warranty_days = ?,
        default_min_wallet_balance = ?,
        allow_negative_wallet_balance = ?,
        max_negative_wallet_limit = ?,
        visit_charge = ?,
        google_review_qr_url = ?,
        google_review_page_url = ?,
        provider_geocoding = ?,
        provider_face_liveness = ?,
        provider_push = ?,
        updated_by_admin_id = ?
       WHERE id = 1`,
      [
        Math.max(1, Math.min(10, Number(b.lead_batch_size ?? oldSettings.lead_batch_size))),
        Math.max(30, Math.min(600, Number(b.lead_accept_timeout_sec ?? oldSettings.lead_accept_timeout_sec))),
        Math.max(20, Math.min(5000, Number(b.gps_verification_radius_m ?? oldSettings.gps_verification_radius_m))),
        Math.max(2, Math.min(120, Number(b.otp_expiry_minutes ?? oldSettings.otp_expiry_minutes))),
        Math.max(0, Number(b.default_service_warranty_days ?? oldSettings.default_service_warranty_days)),
        Math.max(0, Number(b.default_parts_warranty_days ?? oldSettings.default_parts_warranty_days)),
        Number(b.default_min_wallet_balance ?? oldSettings.default_min_wallet_balance),
        b.allow_negative_wallet_balance ? 1 : 0,
        Number(b.max_negative_wallet_limit ?? oldSettings.max_negative_wallet_limit),
        Math.max(0, Number(b.visit_charge ?? oldSettings.visit_charge)),
        b.google_review_qr_url ?? oldSettings.google_review_qr_url,
        b.google_review_page_url ?? oldSettings.google_review_page_url,
        b.provider_geocoding || oldSettings.provider_geocoding,
        b.provider_face_liveness || oldSettings.provider_face_liveness,
        b.provider_push || oldSettings.provider_push,
        auth.admin.adminId,
      ]
    );

    const newSettings = await getPartnerSystemSettings();
    await writeAuditLog({
      actorType: "SUPER_ADMIN",
      actorId: auth.admin.adminId,
      action: "PARTNER_SYSTEM_SETTINGS_UPDATED",
      entityType: "partner_system_settings",
      entityId: 1,
      oldValues: oldSettings,
      newValues: newSettings,
      req,
    });

    return NextResponse.json({ success: true, settings: newSettings });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
