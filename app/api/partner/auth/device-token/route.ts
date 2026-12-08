import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";

export async function POST(req: NextRequest) {
  const auth = await requirePartner(req, { allowUnverified: true });
  if ("error" in auth) return auth.error;

  try {
    const { fcm_token, platform, device_id, app_version } = await req.json();
    if (!fcm_token || !["ANDROID", "IOS"].includes(String(platform || "").toUpperCase())) {
      return NextResponse.json(
        { success: false, error: "fcm_token and platform (ANDROID | IOS) are required." },
        { status: 400 }
      );
    }

    await pool.query(
      `INSERT INTO partner_devices (partner_id, fcm_token, platform, device_id, app_version, is_active, last_seen_at)
       VALUES (?, ?, ?, ?, ?, TRUE, NOW())
       ON DUPLICATE KEY UPDATE is_active = TRUE, last_seen_at = NOW(), app_version = VALUES(app_version)`,
      [
        auth.partner.partnerId,
        String(fcm_token).trim(),
        String(platform).toUpperCase(),
        device_id || null,
        app_version || null,
      ]
    );

    return NextResponse.json({ success: true, message: "Device push token registered." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
