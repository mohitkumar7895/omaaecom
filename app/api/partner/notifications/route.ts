import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  try {
    const [rows]: any = await pool.query(
      `SELECT id, booking_id, category, title, body, data_json, is_read, read_at, created_at
       FROM partner_notifications
       WHERE partner_id = ?
       ORDER BY id DESC LIMIT 100`,
      [auth.partner.partnerId]
    );

    return NextResponse.json({
      success: true,
      unread_count: (rows || []).filter((r: any) => !r.is_read).length,
      notifications: (rows || []).map((r: any) => ({
        ...r,
        is_read: Boolean(r.is_read),
        data: typeof r.data_json === "string" ? JSON.parse(r.data_json) : r.data_json,
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  try {
    const { notification_id, mark_all } = await req.json();
    if (mark_all) {
      await pool.query(
        `UPDATE partner_notifications SET is_read = 1, read_at = NOW() WHERE partner_id = ? AND is_read = 0`,
        [auth.partner.partnerId]
      );
    } else if (notification_id) {
      await pool.query(
        `UPDATE partner_notifications SET is_read = 1, read_at = NOW() WHERE id = ? AND partner_id = ?`,
        [Number(notification_id), auth.partner.partnerId]
      );
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
