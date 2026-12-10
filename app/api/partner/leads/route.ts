import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { toPartnerBookingDTO } from "@/lib/partner/privacy";
import { processExpiredLeadDispatches } from "@/lib/partner/dispatch";
import { getPartnerSystemSettings } from "@/lib/partner/settings";

let lastExpirySweepAt = 0;

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  try {
    if (Date.now() - lastExpirySweepAt > 25000) {
      lastExpirySweepAt = Date.now();
      await processExpiredLeadDispatches().catch(() => {});
    }
    const settings = await getPartnerSystemSettings();

    const dispatchIdParam = req.nextUrl.searchParams.get("dispatch_id");
    const tab = (req.nextUrl.searchParams.get("tab") || "new").toLowerCase();

    let whereClause = "ld.partner_id = ?";
    const queryParams: any[] = [auth.partner.partnerId];

    if (dispatchIdParam && Number.isFinite(Number(dispatchIdParam))) {
      whereClause += " AND ld.id = ?";
      queryParams.push(Number(dispatchIdParam));
    } else {
      let statusClause = "ld.status = 'PENDING' AND ld.expires_at > NOW()";
      if (tab === "accepted") statusClause = "ld.status = 'ACCEPTED'";
      else if (tab === "rejected") statusClause = "ld.status IN ('REJECTED', 'TIMEOUT', 'EXPIRED_TAKEN')";
      else if (tab === "all") statusClause = "1=1";
      whereClause += ` AND ${statusClause}`;
    }

    const [rows]: any = await pool.query(
      `SELECT
         ld.id AS dispatch_id,
         ld.booking_id,
         ld.batch_no,
         ld.dispatch_type,
         ld.status AS dispatch_status,
         ld.expires_at,
         GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), ld.expires_at)) AS sql_seconds_remaining,
         ld.sent_at,
         ld.delivered_at,
         ld.responded_at,
         ld.rejection_reason,
         b.*
       FROM lead_dispatches ld
       JOIN bookings b ON b.id = ld.booking_id
       WHERE ${whereClause}
       ORDER BY ld.id DESC LIMIT 50`,
      queryParams
    );

    const leads = (rows || []).map((r: any) => {
      const dto = toPartnerBookingDTO({ ...r, id: r.booking_id });
      const serviceTitles = (dto.services || [])
        .map((s: any) => s?.title || s?.name)
        .filter(Boolean)
        .join(", ");
      return {
        dispatch_id: Number(r.dispatch_id),
        batch_no: Number(r.batch_no),
        dispatch_type: r.dispatch_type,
        dispatch_status: r.dispatch_status,
        visit_charge: settings.visit_charge,
        service_details: serviceTitles || dto.customer_problem || dto.service_category,
        expires_at: r.expires_at ? new Date(r.expires_at).toISOString() : null,
        seconds_remaining: Number(r.sql_seconds_remaining || 0),
        timeout_sec: settings.lead_accept_timeout_sec,
        sent_at: r.sent_at ? new Date(r.sent_at).toISOString() : null,
        delivered_at: r.delivered_at ? new Date(r.delivered_at).toISOString() : null,
        responded_at: r.responded_at ? new Date(r.responded_at).toISOString() : null,
        rejection_reason: r.rejection_reason || null,
        booking: dto,
      };
    });

    return NextResponse.json({
      success: true,
      server_time: new Date().toISOString(),
      tab,
      leads,
    });
  } catch (error: any) {
    console.error("[GET /api/partner/leads]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
