import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../api/client";
import { OMAA_THEME } from "../theme";

export default function EarningsScreen() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<"ledger" | "commissions" | "invoices">("ledger");
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const res = await apiRequest("/partner/wallet");
      setData(res);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const w = data?.wallet;
  const allTxns = data?.transactions || [];
  const commissionTxns = allTxns.filter(
    (t: any) => t.txn_type === "ACCEPTANCE_COMMISSION" || t.txn_type === "COMPLETION_COMMISSION"
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={styles.walletCard}>
        <View style={styles.walletTop}>
          <Text style={styles.walletLabel}>OMAA Partner Wallet Balance</Text>
          <View style={styles.walletBadge}>
            <Ionicons name="wallet" size={14} color={OMAA_THEME.softGreenDark} />
            <Text style={styles.walletBadgeTxt}>{w?.low_balance_alert ? "LOW" : "ACTIVE"}</Text>
          </View>
        </View>
        <Text style={styles.walletBalance}>₹{Number(w?.current_balance || 0).toFixed(2)}</Text>
        <Text style={styles.walletSub}>
          Minimum Balance: ₹{Number(w?.minimum_balance || 500).toFixed(0)} • Recharged ₹{Number(w?.total_recharged || 0).toFixed(0)}
        </Text>
      </View>

      <View style={styles.row}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Acceptance Comm.</Text>
          <Text style={styles.statVal}>₹{Number(w?.total_acceptance_commission || 0).toFixed(0)}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Completion Comm.</Text>
          <Text style={styles.statVal}>₹{Number(w?.total_completion_commission || 0).toFixed(0)}</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {(
          [
            { id: "ledger", label: "Wallet Ledger" },
            { id: "commissions", label: "Commissions" },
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

      {tab === "ledger" && (
        allTxns.length === 0 ? (
          <Text style={styles.empty}>No wallet transactions yet.</Text>
        ) : (
          allTxns.map((t: any) => (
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
        )
      )}

      {tab === "commissions" && (
        commissionTxns.length === 0 ? (
          <Text style={styles.empty}>No commission deductions recorded yet.</Text>
        ) : (
          commissionTxns.map((t: any) => (
            <View key={t.id} style={styles.txnRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.txnType}>
                  {t.txn_type === "ACCEPTANCE_COMMISSION" ? "Lead Acceptance Commission" : "Service Completion Commission"}
                </Text>
                <Text style={styles.txnDesc}>{t.description}</Text>
                <Text style={styles.txnDate}>{new Date(t.created_at).toLocaleString()}</Text>
              </View>
              <Text style={[styles.txnAmt, styles.debit]}>-₹{Number(t.amount).toFixed(2)}</Text>
            </View>
          ))
        )
      )}

      {tab === "invoices" && (
        (data?.invoices || []).length === 0 ? (
          <Text style={styles.empty}>No completed job invoices yet.</Text>
        ) : (
          (data?.invoices || []).map((inv: any) => (
            <View key={inv.invoice_number} style={styles.txnRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.txnType}>{inv.invoice_number}</Text>
                <Text style={styles.txnDesc}>Mode: {inv.payment_mode || "Pending"} • Admin: {inv.admin_verification_status || "Pending"}</Text>
                <Text style={styles.txnDate}>{new Date(inv.issued_at).toLocaleString()}</Text>
              </View>
              <Text style={styles.invAmt}>₹{Number(inv.total_amount).toFixed(2)}</Text>
            </View>
          ))
        )
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  content: { padding: 16, paddingBottom: 32 },
  walletCard: { backgroundColor: OMAA_THEME.brandBlue, borderRadius: 20, padding: 20, marginBottom: 14 },
  walletTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  walletLabel: { color: "#C7D2FE", fontSize: 12, fontWeight: "700" },
  walletBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: OMAA_THEME.softGreenBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  walletBadgeTxt: { fontSize: 10, fontWeight: "900", color: OMAA_THEME.softGreenDark },
  walletBalance: { color: OMAA_THEME.white, fontSize: 32, fontWeight: "900", marginTop: 6 },
  walletSub: { color: "#A7F3D0", fontSize: 12, marginTop: 6, fontWeight: "600" },
  row: { flexDirection: "row", gap: 10, marginBottom: 14 },
  statBox: { flex: 1, backgroundColor: OMAA_THEME.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: OMAA_THEME.border },
  statLabel: { fontSize: 11, color: OMAA_THEME.textSecondary, fontWeight: "700" },
  statVal: { fontSize: 18, fontWeight: "800", color: OMAA_THEME.brandBlue, marginTop: 4 },
  tabs: { flexDirection: "row", gap: 6, marginBottom: 12 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: OMAA_THEME.surfaceMuted, alignItems: "center" },
  tabBtnActive: { backgroundColor: OMAA_THEME.brandBlue },
  tabText: { fontSize: 11, fontWeight: "700", color: OMAA_THEME.textSecondary },
  tabTextActive: { color: OMAA_THEME.white },
  empty: { textAlign: "center", color: OMAA_THEME.textSecondary, marginTop: 28, fontSize: 13 },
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
