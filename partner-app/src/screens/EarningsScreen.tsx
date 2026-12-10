import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest, getCachedJson, setCachedJson } from "../api/client";
import { OMAA_THEME } from "../theme";

export default function EarningsScreen() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<"all" | "recharges" | "commissions" | "refunds" | "invoices">("all");
  const [refreshing, setRefreshing] = useState(false);

  const load = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await apiRequest("/partner/wallet");
      setData(res);
      setCachedJson("wallet", res);
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  useEffect(() => {
    getCachedJson("wallet").then((cached) => {
      if (cached) {
        setData(cached);
        load(true);
      } else {
        load(false);
      }
    });
  }, []);

  const w = data?.wallet;
  const series: { ym: string; label: string; earnings: number; deductions: number; net: number }[] =
    data?.monthly_series || [];
  const maxBar = Math.max(100, ...series.map((s) => s.earnings));

  const allTxns: any[] = data?.transactions || [];
  const filteredTxns = allTxns.filter((t) => {
    if (tab === "recharges") return t.txn_type === "RECHARGE" || t.txn_type === "ADJUSTMENT_CREDIT";
    if (tab === "commissions")
      return t.txn_type === "ACCEPTANCE_COMMISSION" || t.txn_type === "COMPLETION_COMMISSION";
    if (tab === "refunds") return t.txn_type === "REFUND";
    return true;
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Paisa & Wallet</Text>
        <View style={[styles.statusBadge, w?.low_balance_alert && { backgroundColor: OMAA_THEME.roseBg }]}>
          <Text style={[styles.statusBadgeTxt, w?.low_balance_alert && { color: OMAA_THEME.rose }]}>
            {w?.low_balance_alert ? "LOW BALANCE" : "ACTIVE WALLET"}
          </Text>
        </View>
      </View>

      {/* Monthly Earnings 6-Month Bar Chart Card (UC Paisa Inspiration) */}
      <View style={styles.chartCard}>
        <Text style={styles.chartAmount}>₹{Number(w?.this_month_earnings || 0).toFixed(0)}</Text>
        <Text style={styles.chartSub}>This month&apos;s earnings (from completed invoices)</Text>

        <View style={styles.barsRow}>
          {series.map((m, i) => {
            const pct = Math.max(8, Math.round((m.earnings / maxBar) * 86));
            const isCurrent = i === series.length - 1;
            return (
              <View key={m.ym} style={styles.barCol}>
                <View style={styles.barBg}>
                  <View
                    style={[
                      styles.barFill,
                      { height: `${pct}%` },
                      isCurrent && { backgroundColor: OMAA_THEME.softGreenDark },
                    ]}
                  />
                </View>
                <Text style={[styles.barLbl, isCurrent && styles.barLblActive]}>{m.label}</Text>
                {isCurrent && <View style={styles.barUnderline} />}
              </View>
            );
          })}
        </View>
      </View>

      {/* 3-Box Settlement Summary (UC Settlement Inspiration) */}
      <View style={styles.settlementRow}>
        <View style={styles.settleCard}>
          <Ionicons name="business-outline" size={18} color={OMAA_THEME.primaryBlue} />
          <Text style={styles.settleVal}>₹{Number(w?.online_collected || 0).toFixed(0)}</Text>
          <Text style={styles.settleLbl}>UPI / Bank</Text>
        </View>
        <View style={styles.settleCard}>
          <Ionicons name="cash-outline" size={18} color={OMAA_THEME.softGreenDark} />
          <Text style={styles.settleVal}>₹{Number(w?.cash_collected || 0).toFixed(0)}</Text>
          <Text style={styles.settleLbl}>Cash Collected</Text>
        </View>
        <View style={styles.settleCard}>
          <Ionicons name="wallet-outline" size={18} color={OMAA_THEME.brandBlue} />
          <Text style={styles.settleVal}>₹{Number(w?.current_balance || 0).toFixed(0)}</Text>
          <Text style={styles.settleLbl}>Wallet Bal.</Text>
        </View>
      </View>

      {/* Monthly Breakdown Rows (Total Earnings / Total Deductions / Net) */}
      <View style={styles.breakdownCard}>
        <View style={styles.breakRow}>
          <View style={[styles.breakIcon, { backgroundColor: OMAA_THEME.softGreenBg }]}>
            <Ionicons name="arrow-down-circle" size={20} color={OMAA_THEME.softGreenDark} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breakVal}>₹{Number(w?.this_month_earnings || 0).toFixed(0)}</Text>
            <Text style={styles.breakLbl}>This month total earnings</Text>
          </View>
        </View>
        <View style={styles.breakRow}>
          <View style={[styles.breakIcon, { backgroundColor: OMAA_THEME.amberBg }]}>
            <Ionicons name="arrow-up-circle" size={20} color={OMAA_THEME.amber} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breakVal}>₹{Number(w?.this_month_deductions || 0).toFixed(0)}</Text>
            <Text style={styles.breakLbl}>Commission deductions (Accept + Complete)</Text>
          </View>
        </View>
        <View style={[styles.breakRow, { borderBottomWidth: 0 }]}>
          <View style={[styles.breakIcon, { backgroundColor: OMAA_THEME.softBlueBg }]}>
            <Ionicons name="checkmark-done-circle" size={20} color={OMAA_THEME.brandBlue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.breakVal}>₹{Number(w?.this_month_net || 0).toFixed(0)}</Text>
            <Text style={styles.breakLbl}>Net partner earnings</Text>
          </View>
        </View>
      </View>

      {/* Filter Tabs (All | Recharges | Commissions | Refunds | Invoices) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        <View style={styles.tabs}>
          {(
            [
              { id: "all", label: "All" },
              { id: "recharges", label: "Recharges" },
              { id: "commissions", label: "Commissions" },
              { id: "refunds", label: "Refunds" },
              { id: "invoices", label: "Invoices" },
            ] as const
          ).map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.tabBtn, tab === t.id && styles.tabBtnActive]}
              onPress={() => setTab(t.id)}
            >
              <Text style={[styles.tabText, tab === t.id && styles.tabTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {tab === "invoices" ? (
        (data?.invoices || []).length === 0 ? (
          <Text style={styles.empty}>No completed job invoices yet.</Text>
        ) : (
          (data?.invoices || []).map((inv: any) => (
            <View key={inv.invoice_number} style={styles.txnRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.txnType}>{inv.invoice_number}</Text>
                <Text style={styles.txnDesc}>
                  Mode: {inv.payment_mode || "Pending"} • Admin: {inv.admin_verification_status || "Pending"}
                </Text>
                <Text style={styles.txnDate}>{new Date(inv.issued_at).toLocaleString()}</Text>
              </View>
              <Text style={styles.invAmt}>₹{Number(inv.total_amount).toFixed(2)}</Text>
            </View>
          ))
        )
      ) : filteredTxns.length === 0 ? (
        <Text style={styles.empty}>No transactions in this category yet.</Text>
      ) : (
        filteredTxns.map((t: any) => (
          <View key={t.id} style={styles.txnRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.txnType}>{t.txn_type.replace(/_/g, " ")}</Text>
              <Text style={styles.txnDesc}>{t.description}</Text>
              <Text style={styles.txnDate}>{new Date(t.created_at).toLocaleString()}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={[styles.txnAmt, t.direction === "CREDIT" ? styles.credit : styles.debit]}>
                {t.direction === "CREDIT" ? "+" : "-"}₹{Number(t.amount).toFixed(2)}
              </Text>
              <Text style={styles.txnBal}>Bal: ₹{Number(t.balance_after).toFixed(2)}</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  content: { padding: 16, paddingBottom: 36 },
  pageHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  pageTitle: { fontSize: 22, fontWeight: "900", color: OMAA_THEME.textPrimary },
  statusBadge: { backgroundColor: OMAA_THEME.softGreenBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  statusBadgeTxt: { fontSize: 10, fontWeight: "900", color: OMAA_THEME.softGreenDark },
  chartCard: {
    backgroundColor: "#ECFDF5",
    borderColor: OMAA_THEME.softGreenBorder,
    borderWidth: 1,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  chartAmount: { fontSize: 28, fontWeight: "900", color: OMAA_THEME.softGreenDark },
  chartSub: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.textPrimary, marginTop: 2, marginBottom: 16 },
  barsRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", height: 105 },
  barCol: { flex: 1, alignItems: "center", height: "100%", justifyContent: "flex-end" },
  barBg: { width: 28, height: 76, backgroundColor: "#D1FAE5", borderRadius: 6, justifyContent: "flex-end", overflow: "hidden" },
  barFill: { width: "100%", backgroundColor: OMAA_THEME.softGreen, borderRadius: 6 },
  barLbl: { fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 6, fontWeight: "600" },
  barLblActive: { color: OMAA_THEME.textPrimary, fontWeight: "900" },
  barUnderline: { width: 24, height: 2.5, backgroundColor: OMAA_THEME.softGreenDark, marginTop: 3, borderRadius: 2 },
  settlementRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  settleCard: {
    flex: 1,
    backgroundColor: OMAA_THEME.white,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  settleVal: { fontSize: 16, fontWeight: "900", color: OMAA_THEME.textPrimary, marginTop: 6 },
  settleLbl: { fontSize: 11, fontWeight: "600", color: OMAA_THEME.textSecondary, marginTop: 2 },
  breakdownCard: {
    backgroundColor: OMAA_THEME.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
    marginBottom: 14,
  },
  breakRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderColor: OMAA_THEME.surfaceMuted },
  breakIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: "center", alignItems: "center" },
  breakVal: { fontSize: 16, fontWeight: "900", color: OMAA_THEME.textPrimary },
  breakLbl: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 1 },
  tabs: { flexDirection: "row", gap: 8 },
  tabBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, backgroundColor: OMAA_THEME.surfaceMuted },
  tabBtnActive: { backgroundColor: OMAA_THEME.brandBlue },
  tabText: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.textSecondary },
  tabTextActive: { color: OMAA_THEME.white },
  empty: { textAlign: "center", color: OMAA_THEME.textSecondary, marginTop: 24, fontSize: 13 },
  txnRow: {
    flexDirection: "row",
    backgroundColor: OMAA_THEME.white,
    borderRadius: 14,
    padding: 13,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  txnType: { fontSize: 12, fontWeight: "800", color: OMAA_THEME.textPrimary },
  txnDesc: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 2 },
  txnDate: { fontSize: 10, color: OMAA_THEME.textMuted, marginTop: 4 },
  txnAmt: { fontSize: 15, fontWeight: "800" },
  invAmt: { fontSize: 15, fontWeight: "900", color: OMAA_THEME.softGreenDark, alignSelf: "center" },
  credit: { color: OMAA_THEME.softGreenDark },
  debit: { color: OMAA_THEME.rose },
  txnBal: { fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 2 },
});
