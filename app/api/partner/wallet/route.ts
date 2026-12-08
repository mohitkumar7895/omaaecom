import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { getPartnerSystemSettings } from "@/lib/partner/settings";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const pid = auth.partner.partnerId;
  try {
    const settings = await getPartnerSystemSettings();
    const [[pRow]]: any = await pool.query(
      `SELECT wallet_balance, min_wallet_balance_override FROM partners WHERE id = ? LIMIT 1`,
      [pid]
    );
    const [txns]: any = await pool.query(
      `SELECT id, booking_id, txn_type, direction, amount, balance_before, balance_after,
              reference_id, description, created_at
       FROM partner_wallet_transactions
       WHERE partner_id = ?
       ORDER BY id DESC LIMIT 100`,
      [pid]
    );
    const [[summary]]: any = await pool.query(
      `SELECT
        COALESCE(SUM(CASE WHEN txn_type = 'ACCEPTANCE_COMMISSION' THEN amount ELSE 0 END), 0) AS total_acceptance_commission,
        COALESCE(SUM(CASE WHEN txn_type = 'COMPLETION_COMMISSION' THEN amount ELSE 0 END), 0) AS total_completion_commission,
        COALESCE(SUM(CASE WHEN txn_type = 'RECHARGE' THEN amount ELSE 0 END), 0) AS total_recharged,
        COALESCE(SUM(CASE WHEN txn_type = 'REFUND' THEN amount ELSE 0 END), 0) AS total_refunded
       FROM partner_wallet_transactions WHERE partner_id = ?`,
      [pid]
    );
    const [invoices]: any = await pool.query(
      `SELECT ji.invoice_number, ji.booking_id, ji.total_amount, ji.issued_at,
              jp.payment_mode, jp.admin_verification_status
       FROM job_invoices ji
       LEFT JOIN job_payments jp ON jp.invoice_id = ji.id
       WHERE ji.partner_id = ?
       ORDER BY ji.id DESC LIMIT 50`,
      [pid]
    );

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
      },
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
