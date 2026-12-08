import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, TouchableOpacity } from "react-native";
import { apiRequest } from "../api/client";

export default function EarningsScreen() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<"ledger" | "invoices">("ledger");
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={styles.walletCard}>
        <Text style={styles.walletLabel}>OMAA Partner Wallet Balance</Text>
        <Text style={styles.walletBalance}>₹{Number(w?.current_balance || 0).toFixed(2)}</Text>
        <Text style={styles.walletSub}>
          Min Balance: ₹{Number(w?.minimum_balance || 500).toFixed(0)} {w?.low_balance_alert ? "• ⚠️ LOW BALANCE" : "• ✓ Healthy"}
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
        <TouchableOpacity
          style={[styles.tabBtn, tab === "ledger" && styles.tabBtnActive]}
          onPress={() => setTab("ledger")}
        >
          <Text style={[styles.tabText, tab === "ledger" && styles.tabTextActive]}>Wallet Ledger</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, tab === "invoices" && styles.tabBtnActive]}
          onPress={() => setTab("invoices")}
        >
          <Text style={[styles.tabText, tab === "invoices" && styles.tabTextActive]}>Invoices & Payments</Text>
        </TouchableOpacity>
      </View>

      {tab === "ledger" ? (
        (data?.transactions || []).length === 0 ? (
          <Text style={styles.empty}>No wallet transactions yet.</Text>
        ) : (
          (data?.transactions || []).map((t: any) => (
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
      ) : (data?.invoices || []).length === 0 ? (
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
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 32 },
  walletCard: { backgroundColor: "#0F172A", borderRadius: 18, padding: 20, marginBottom: 14 },
  walletLabel: { color: "#94A3B8", fontSize: 12, fontWeight: "700" },
  walletBalance: { color: "#FFFFFF", fontSize: 32, fontWeight: "900", marginTop: 6 },
  walletSub: { color: "#A5B4FC", fontSize: 12, marginTop: 6 },
  row: { flexDirection: "row", gap: 10, marginBottom: 14 },
  statBox: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  statLabel: { fontSize: 11, color: "#64748B", fontWeight: "700" },
  statVal: { fontSize: 18, fontWeight: "800", color: "#0F172A", marginTop: 4 },
  tabs: { flexDirection: "row", gap: 8, marginBottom: 12 },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: "#E2E8F0", alignItems: "center" },
  tabBtnActive: { backgroundColor: "#4F46E5" },
  tabText: { fontSize: 12, fontWeight: "700", color: "#334155" },
  tabTextActive: { color: "#FFFFFF" },
  empty: { textAlign: "center", color: "#64748B", marginTop: 28, fontSize: 13 },
  txnRow: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  txnType: { fontSize: 12, fontWeight: "800", color: "#0F172A" },
  txnDesc: { fontSize: 12, color: "#475569", marginTop: 2 },
  txnDate: { fontSize: 10, color: "#94A3B8", marginTop: 4 },
  txnAmt: { fontSize: 15, fontWeight: "800" },
  invAmt: { fontSize: 15, fontWeight: "900", color: "#0F172A", alignSelf: "center" },
  credit: { color: "#059669" },
  debit: { color: "#E11D48" },
  txnBal: { fontSize: 11, color: "#64748B", marginTop: 2 },
});
