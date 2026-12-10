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
      [[pRow]],
      [txns],
      [[summary]],
      [invoices],
      [[cashStats]],
      [invMonthly],
      [commMonthly],
    ]: any = await Promise.all([
      getPartnerSystemSettings(),
      pool.query(
        `SELECT wallet_balance, min_wallet_balance_override FROM partners WHERE id = ? LIMIT 1`,
        [pid]
      ),
      pool.query(
        `SELECT id, booking_id, txn_type, direction, amount, balance_before, balance_after,
                reference_id, description, created_at
         FROM partner_wallet_transactions
         WHERE partner_id = ?
         ORDER BY id DESC LIMIT 100`,
        [pid]
      ),
      pool.query(
        `SELECT
          COALESCE(SUM(CASE WHEN txn_type = 'ACCEPTANCE_COMMISSION' THEN amount ELSE 0 END), 0) AS total_acceptance_commission,
          COALESCE(SUM(CASE WHEN txn_type = 'COMPLETION_COMMISSION' THEN amount ELSE 0 END), 0) AS total_completion_commission,
          COALESCE(SUM(CASE WHEN txn_type = 'RECHARGE' THEN amount ELSE 0 END), 0) AS total_recharged,
          COALESCE(SUM(CASE WHEN txn_type = 'REFUND' THEN amount ELSE 0 END), 0) AS total_refunded
         FROM partner_wallet_transactions WHERE partner_id = ?`,
        [pid]
      ),
      pool.query(
        `SELECT ji.invoice_number, ji.booking_id, ji.total_amount, ji.issued_at,
                jp.payment_mode, jp.admin_verification_status
         FROM job_invoices ji
         LEFT JOIN job_payments jp ON jp.invoice_id = ji.id
         WHERE ji.partner_id = ?
         ORDER BY ji.id DESC LIMIT 50`,
        [pid]
      ),
      pool.query(
        `SELECT
          COALESCE(SUM(CASE WHEN payment_mode = 'CASH' THEN amount ELSE 0 END), 0) AS cash_collected,
          COALESCE(SUM(CASE WHEN payment_mode IN ('UPI','BANK_TRANSFER') THEN amount ELSE 0 END), 0) AS online_collected
         FROM job_payments WHERE partner_id = ?`,
        [pid]
      ),
      pool.query(
        `SELECT DATE_FORMAT(issued_at, '%Y-%m') AS ym, COALESCE(SUM(total_amount), 0) AS gross
         FROM job_invoices
         WHERE partner_id = ? AND issued_at >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 5 MONTH)
         GROUP BY ym`,
        [pid]
      ),
      pool.query(
        `SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COALESCE(SUM(amount), 0) AS deductions
         FROM partner_wallet_transactions
         WHERE partner_id = ? AND direction = 'DEBIT'
           AND created_at >= DATE_SUB(DATE_FORMAT(CURDATE(), '%Y-%m-01'), INTERVAL 5 MONTH)
         GROUP BY ym`,
        [pid]
      ),
    ]);

    const invMap: Record<string, number> = {};
    for (const r of invMonthly || []) invMap[r.ym] = Number(r.gross || 0);
    const commMap: Record<string, number> = {};
    for (const r of commMonthly || []) commMap[r.ym] = Number(r.deductions || 0);

    const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlySeries: { ym: string; label: string; earnings: number; deductions: number; net: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const earnings = invMap[ym] || 0;
      const deductions = commMap[ym] || 0;
      monthlySeries.push({
        ym,
        label: monthLabels[d.getMonth()],
        earnings,
        deductions,
        net: Math.max(0, earnings - deductions),
      });
    }

    const thisMonth = monthlySeries[monthlySeries.length - 1] || { earnings: 0, deductions: 0, net: 0 };

    const balance = Number(pRow?.wallet_balance || 0);
    const minBalance =
      pRow?.min_wallet_balance_override !== null && pRow?.min_wallet_balance_override !== undefined
        ? Number(pRow.min_wallet_balance_override)
        : settings.default_min_wallet_balance;

    return NextResponse.json({
      success: true,
      wallet: {
        current_balance: balance,
        minimum_balance: minBalance,
        low_balance_alert: balance < minBalance,
        allow_negative_balance: settings.allow_negative_wallet_balance,
        total_acceptance_commission: Number(summary?.total_acceptance_commission || 0),
        total_completion_commission: Number(summary?.total_completion_commission || 0),
        total_recharged: Number(summary?.total_recharged || 0),
        total_refunded: Number(summary?.total_refunded || 0),
        this_month_earnings: thisMonth.earnings,
        this_month_deductions: thisMonth.deductions,
        this_month_net: thisMonth.net,
        cash_collected: Number(cashStats?.cash_collected || 0),
        online_collected: Number(cashStats?.online_collected || 0),
      },
      monthly_series: monthlySeries,
      transactions: (txns || []).map((t: any) => ({
        ...t,
        amount: Number(t.amount),
        balance_before: Number(t.balance_before),
        balance_after: Number(t.balance_after),
      })),
      invoices: invoices || [],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
