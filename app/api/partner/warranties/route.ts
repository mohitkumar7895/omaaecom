import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  try {
    // Privacy: strictly exclude customer_phone from partner response!
    const [rows]: any = await pool.query(
      `SELECT id, booking_id, order_id, customer_name, warranty_type, item_description,
              issued_date, expiry_date, days_valid, status, created_at
       FROM warranties
       WHERE partner_id = ?
       ORDER BY id DESC LIMIT 100`,
      [auth.partner.partnerId]
    );

    return NextResponse.json({ success: true, warranties: rows || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
