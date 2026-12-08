import { PoolConnection } from "mysql2/promise";
import { getPartnerSystemSettings } from "./settings";
import { createPartnerNotification } from "./audit";

export type CommissionStage = "LEAD_ACCEPTANCE" | "JOB_COMPLETION";
export type CommissionModel = "FIXED" | "PERCENTAGE" | "FIXED_PLUS_PERCENTAGE";

export interface CommissionCalculation {
  amount: number;
  rule: {
    id: number | null;
    category_id: number | null;
    stage: CommissionStage;
    model: CommissionModel;
    fixed_amount: number;
    percentage_rate: number;
  };
}

/**
 * Resolves category-specific commission rule first, falling back to global rule (category_id IS NULL).
 * Supports all 3 Admin models: FIXED, PERCENTAGE, FIXED_PLUS_PERCENTAGE.
 */
export async function calculateCommission(
  conn: PoolConnection,
  params: {
    categoryId: number | null;
    stage: CommissionStage;
    baseAmount: number;
  }
): Promise<CommissionCalculation> {
  const [rows]: any = await conn.query(
    `SELECT id, category_id, stage, model, fixed_amount, percentage_rate
     FROM commission_rules
     WHERE stage = ? AND is_active = 1 AND (category_id = ? OR category_id IS NULL)
     ORDER BY CASE WHEN category_id IS NOT NULL THEN 0 ELSE 1 END
     LIMIT 1`,
    [params.stage, params.categoryId]
  );

  if (!rows || rows.length === 0) {
    return {
      amount: 0,
      rule: {
        id: null,
        category_id: null,
        stage: params.stage,
        model: "FIXED",
        fixed_amount: 0,
        percentage_rate: 0,
      },
    };
  }

  const r = rows[0];
  const fixed = Number(r.fixed_amount || 0);
  const pct = Number(r.percentage_rate || 0);
  const base = Number(params.baseAmount || 0);

  let amount = 0;
  if (r.model === "FIXED") {
    amount = fixed;
  } else if (r.model === "PERCENTAGE") {
    amount = (base * pct) / 100;
  } else if (r.model === "FIXED_PLUS_PERCENTAGE") {
    amount = fixed + (base * pct) / 100;
  }

  amount = Math.max(0, Math.round(amount * 100) / 100);

  return {
    amount,
    rule: {
      id: Number(r.id),
      category_id: r.category_id ? Number(r.category_id) : null,
      stage: r.stage,
      model: r.model,
      fixed_amount: fixed,
      percentage_rate: pct,
    },
  };
}

export type WalletTxnType =
  | "RECHARGE"
  | "ACCEPTANCE_COMMISSION"
  | "COMPLETION_COMMISSION"
  | "REFUND"
  | "ADJUSTMENT_CREDIT"
  | "ADJUSTMENT_DEBIT";

/**
 * Atomic Wallet Ledger Operation (must be called inside an active DB transaction).
 * Uses SELECT ... FOR UPDATE on partner row to prevent concurrent balance races.
 */
export async function applyWalletTransaction(
  conn: PoolConnection,
  params: {
    partnerId: number;
    bookingId?: number | null;
    txnType: WalletTxnType;
    direction: "CREDIT" | "DEBIT";
    amount: number;
    description: string;
    ruleSnapshot?: any;
    referenceId?: string | null;
    createdByAdminId?: number | null;
    enforceBalancePolicy?: boolean;
  }
): Promise<{
  balanceBefore: number;
  balanceAfter: number;
  lowBalanceTriggered: boolean;
}> {
  const amt = Math.round(Math.max(0, Number(params.amount || 0)) * 100) / 100;
  const [partnerRows]: any = await conn.query(
    `SELECT wallet_balance, min_wallet_balance_override FROM partners WHERE id = ? FOR UPDATE`,
    [params.partnerId]
  );

  if (!partnerRows || partnerRows.length === 0) {
    throw new Error("Partner wallet record not found");
  }

  const settings = await getPartnerSystemSettings();
  const balanceBefore = Number(partnerRows[0].wallet_balance || 0);
  const minThreshold =
    partnerRows[0].min_wallet_balance_override !== null &&
    partnerRows[0].min_wallet_balance_override !== undefined
      ? Number(partnerRows[0].min_wallet_balance_override)
      : settings.default_min_wallet_balance;

  const balanceAfter =
    params.direction === "CREDIT"
      ? Math.round((balanceBefore + amt) * 100) / 100
      : Math.round((balanceBefore - amt) * 100) / 100;

  if (params.direction === "DEBIT" && params.enforceBalancePolicy) {
    const floor = settings.allow_negative_wallet_balance
      ? -Math.abs(settings.max_negative_wallet_limit)
      : 0;
    if (balanceAfter < floor) {
      const err: any = new Error(
        `Insufficient wallet balance. Available: ₹${balanceBefore.toFixed(2)}, Required: ₹${amt.toFixed(2)}. Please recharge your OMAA wallet.`
      );
      err.code = "INSUFFICIENT_WALLET_BALANCE";
      err.status = 402;
      throw err;
    }
  }

  await conn.query(`UPDATE partners SET wallet_balance = ? WHERE id = ?`, [
    balanceAfter,
    params.partnerId,
  ]);

  await conn.query(
    `INSERT INTO partner_wallet_transactions
     (partner_id, booking_id, txn_type, direction, amount, balance_before, balance_after, commission_rule_snapshot, reference_id, description, created_by_admin_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      params.partnerId,
      params.bookingId ?? null,
      params.txnType,
      params.direction,
      amt,
      balanceBefore,
      balanceAfter,
      params.ruleSnapshot ? JSON.stringify(params.ruleSnapshot) : null,
      params.referenceId ?? null,
      params.description,
      params.createdByAdminId ?? null,
    ]
  );

  const lowBalanceTriggered = params.direction === "DEBIT" && balanceAfter < minThreshold;
  if (lowBalanceTriggered) {
    createPartnerNotification({
      partnerId: params.partnerId,
      bookingId: params.bookingId ?? null,
      category: "WALLET_LOW_BALANCE",
      title: "Low OMAA Wallet Balance",
      body: `Your wallet balance is ₹${balanceAfter.toFixed(2)} (minimum ₹${minThreshold.toFixed(2)}). Recharge soon to keep receiving leads.`,
      data: { wallet_balance: balanceAfter, min_balance: minThreshold },
    }).catch(() => {});
  }

  return { balanceBefore, balanceAfter, lowBalanceTriggered };
}
