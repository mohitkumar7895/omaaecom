import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const [[partnerCounts]]: any = await pool.query(`
      SELECT
        COUNT(*) AS total_partners,
        SUM(CASE WHEN kyc_status = 'PENDING' THEN 1 ELSE 0 END) AS pending_kyc,
        SUM(CASE WHEN kyc_status = 'APPROVED' AND is_active = 1 THEN 1 ELSE 0 END) AS active_partners,
        SUM(CASE WHEN is_available = 1 AND is_active = 1 THEN 1 ELSE 0 END) AS online_partners
      FROM partners
    `);

    const [[jobCounts]]: any = await pool.query(`
      SELECT
        COUNT(*) AS total_bookings,
        SUM(CASE WHEN booking_source = 'PHONE_ADMIN' THEN 1 ELSE 0 END) AS phone_bookings,
        SUM(CASE WHEN job_status IN ('NEW','DISPATCHING') THEN 1 ELSE 0 END) AS unassigned_jobs,
        SUM(CASE WHEN job_status = 'SELFIE_VERIFIED' THEN 1 ELSE 0 END) AS awaiting_otp,
        SUM(CASE WHEN job_status = 'ESTIMATE_SUBMITTED' THEN 1 ELSE 0 END) AS awaiting_estimate_approval,
        SUM(CASE WHEN job_status IN ('WORK_COMPLETED','PAYMENT_RECORDED','CLOSED') THEN 1 ELSE 0 END) AS completed_jobs
      FROM bookings
    `);

    const [[financeCounts]]: any = await pool.query(`
      SELECT
        COALESCE(SUM(CASE WHEN txn_type = 'ACCEPTANCE_COMMISSION' THEN amount ELSE 0 END), 0) AS total_acceptance_comm,
        COALESCE(SUM(CASE WHEN txn_type = 'COMPLETION_COMMISSION' THEN amount ELSE 0 END), 0) AS total_completion_comm,
        COALESCE(SUM(CASE WHEN txn_type = 'RECHARGE' THEN amount ELSE 0 END), 0) AS total_recharges
      FROM partner_wallet_transactions
    `);

    const [selfies]: any = await pool.query(`
      SELECT s.*, p.full_name AS partner_name, p.partner_code, b.order_id
      FROM job_selfie_verifications s
      JOIN partners p ON p.id = s.partner_id
      JOIN bookings b ON b.id = s.booking_id
      ORDER BY s.id DESC LIMIT 30
    `);

    const [auditLogs]: any = await pool.query(`
      SELECT * FROM audit_logs ORDER BY id DESC LIMIT 50
    `);

    const [performance]: any = await pool.query(`
      SELECT
        p.id, p.partner_code, p.full_name, p.mobile, p.kyc_status, p.is_active, p.is_available,
        p.wallet_balance, p.rating_avg,
        (SELECT COUNT(*) FROM bookings b WHERE b.assigned_partner_id = p.id AND b.job_status IN ('WORK_COMPLETED','PAYMENT_RECORDED','CLOSED')) AS completed_jobs,
        (SELECT COUNT(*) FROM lead_dispatches ld WHERE ld.partner_id = p.id AND ld.status = 'ACCEPTED') AS accepted_leads,
        (SELECT COUNT(*) FROM lead_dispatches ld WHERE ld.partner_id = p.id AND ld.status = 'REJECTED') AS rejected_leads
      FROM partners p
      ORDER BY completed_jobs DESC, p.id DESC LIMIT 50
    `);

    const [reviews]: any = await pool.query(`
      SELECT crl.*, p.full_name AS partner_name, b.order_id, b.customer_name
      FROM company_review_logs crl
      JOIN partners p ON p.id = crl.partner_id
      JOIN bookings b ON b.id = crl.booking_id
      ORDER BY crl.id DESC LIMIT 30
    `);

    return NextResponse.json({
      success: true,
      summary: {
        ...partnerCounts,
        ...jobCounts,
        total_acceptance_comm: Number(financeCounts?.total_acceptance_comm || 0),
        total_completion_comm: Number(financeCounts?.total_completion_comm || 0),
        total_recharges: Number(financeCounts?.total_recharges || 0),
      },
      selfie_verifications: selfies || [],
      partner_performance: performance || [],
      company_reviews: reviews || [],
      audit_logs: auditLogs || [],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
