import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ dispatchId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { dispatchId } = await context.params;
  await pool.query(
    `UPDATE lead_dispatches SET delivered_at = COALESCE(delivered_at, NOW()), push_status = 'DELIVERED'
     WHERE id = ? AND partner_id = ?`,
    [Number(dispatchId), auth.partner.partnerId]
  );
  return NextResponse.json({ success: true });
}
