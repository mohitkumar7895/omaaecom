import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { toPartnerBookingDTO } from "@/lib/partner/privacy";
import { processExpiredLeadDispatches } from "@/lib/partner/dispatch";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  try {
    // Automatically sweep any timed-out dispatches before returning active leads
    await processExpiredLeadDispatches().catch(() => {});

    const tab = (req.nextUrl.searchParams.get("tab") || "new").toLowerCase();
    let statusClause = "ld.status = 'PENDING' AND ld.expires_at > NOW()";
    if (tab === "accepted") statusClause = "ld.status = 'ACCEPTED'";
    else if (tab === "rejected") statusClause = "ld.status IN ('REJECTED', 'TIMEOUT', 'EXPIRED_TAKEN')";
    else if (tab === "all") statusClause = "1=1";

    const [rows]: any = await pool.query(
      `SELECT
         ld.id AS dispatch_id,
         ld.booking_id,
         ld.batch_no,
         ld.dispatch_type,
         ld.status AS dispatch_status,
         ld.expires_at,
         ld.sent_at,
         ld.delivered_at,
         ld.responded_at,
         ld.rejection_reason,
         b.*
       FROM lead_dispatches ld
       JOIN bookings b ON b.id = ld.booking_id
       WHERE ld.partner_id = ? AND ${statusClause}
       ORDER BY ld.id DESC LIMIT 50`,
      [auth.partner.partnerId]
    );

    const leads = (rows || []).map((r: any) => ({
      dispatch_id: Number(r.dispatch_id),
      batch_no: Number(r.batch_no),
      dispatch_type: r.dispatch_type,
      dispatch_status: r.dispatch_status,
      expires_at: r.expires_at ? new Date(r.expires_at).toISOString() : null,
      seconds_remaining: r.expires_at
        ? Math.max(0, Math.floor((new Date(r.expires_at).getTime() - Date.now()) / 1000))
        : 0,
      sent_at: r.sent_at ? new Date(r.sent_at).toISOString() : null,
      delivered_at: r.delivered_at ? new Date(r.delivered_at).toISOString() : null,
      responded_at: r.responded_at ? new Date(r.responded_at).toISOString() : null,
      rejection_reason: r.rejection_reason || null,
      booking: toPartnerBookingDTO({ ...r, id: r.booking_id }),
    }));

    return NextResponse.json({ success: true, tab, leads });
  } catch (error: any) {
    console.error("[GET /api/partner/leads]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
