import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { getPartnerSystemSettings } from "@/lib/partner/settings";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const pid = auth.partner.partnerId;
  try {
    const [
      settings,
      [[leadStats]],
      [[jobStats]],
      [[earningStats]],
      [[commStats]],
      [[pRow]],
    ]: any = await Promise.all([
      getPartnerSystemSettings(),
      pool.query(
        `SELECT
          COUNT(*) AS total_leads,
          SUM(CASE WHEN status = 'PENDING' AND expires_at > NOW() THEN 1 ELSE 0 END) AS new_leads,
          SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_leads
         FROM lead_dispatches WHERE partner_id = ?`,
        [pid]
      ),
      pool.query(
        `SELECT
          SUM(CASE WHEN job_status IN ('ACCEPTED','ON_THE_WAY','ARRIVED','SELFIE_VERIFIED','OTP_VERIFIED','DIAGNOSIS_DONE','ESTIMATE_SUBMITTED','ESTIMATE_APPROVED','WORK_IN_PROGRESS') THEN 1 ELSE 0 END) AS accepted_jobs,
          SUM(CASE WHEN DATE(booking_date) = CURDATE() AND job_status != 'CANCELLED' THEN 1 ELSE 0 END) AS todays_jobs,
          SUM(CASE WHEN job_status IN ('ACCEPTED','ON_THE_WAY','ARRIVED','SELFIE_VERIFIED','OTP_VERIFIED','DIAGNOSIS_DONE','ESTIMATE_SUBMITTED','ESTIMATE_APPROVED','WORK_IN_PROGRESS') THEN 1 ELSE 0 END) AS pending_jobs,
          SUM(CASE WHEN job_status IN ('WORK_COMPLETED','PAYMENT_RECORDED','CLOSED') THEN 1 ELSE 0 END) AS completed_jobs
         FROM bookings WHERE assigned_partner_id = ?`,
        [pid]
      ),
      pool.query(
        `SELECT COALESCE(SUM(total_amount), 0) AS total_earnings
         FROM job_invoices WHERE partner_id = ?`,
        [pid]
      ),
      pool.query(
        `SELECT
          COALESCE(SUM(CASE WHEN txn_type = 'ACCEPTANCE_COMMISSION' THEN amount ELSE 0 END), 0) AS acceptance_commission,
          COALESCE(SUM(CASE WHEN txn_type = 'COMPLETION_COMMISSION' THEN amount ELSE 0 END), 0) AS completion_commission
         FROM partner_wallet_transactions WHERE partner_id = ?`,
        [pid]
      ),
      pool.query(
        `SELECT wallet_balance, min_wallet_balance_override, rating_avg, total_ratings, is_available, max_daily_jobs
         FROM partners WHERE id = ? LIMIT 1`,
        [pid]
      ),
    ]);

    const walletBalance = Number(pRow?.wallet_balance || 0);
    const minBalance =
      pRow?.min_wallet_balance_override !== null && pRow?.min_wallet_balance_override !== undefined
        ? Number(pRow.min_wallet_balance_override)
        : settings.default_min_wallet_balance;

    return NextResponse.json({
      success: true,
      dashboard: {
        total_leads: Number(leadStats?.total_leads || 0),
        new_leads: Number(leadStats?.new_leads || 0),
        accepted_jobs: Number(jobStats?.accepted_jobs || 0),
        todays_jobs: Number(jobStats?.todays_jobs || 0),
        pending_jobs: Number(jobStats?.pending_jobs || 0),
        completed_jobs: Number(jobStats?.completed_jobs || 0),
        rejected_leads: Number(leadStats?.rejected_leads || 0),
        total_earnings: Number(earningStats?.total_earnings || 0),
        acceptance_commission: Number(commStats?.acceptance_commission || 0),
        completion_commission: Number(commStats?.completion_commission || 0),
        wallet_balance: walletBalance,
        min_wallet_balance: minBalance,
        low_balance_alert: walletBalance < minBalance,
        partner_rating: Number(pRow?.rating_avg || 5),
        total_ratings: Number(pRow?.total_ratings || 0),
        is_available: Boolean(pRow?.is_available),
        max_daily_jobs: Number(pRow?.max_daily_jobs || 5),
      },
    });
  } catch (error: any) {
    console.error("[GET /api/partner/dashboard]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
