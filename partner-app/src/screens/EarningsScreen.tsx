import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl } from "react-native";
import { apiRequest } from "../api/client";

export default function EarningsScreen() {
  const [data, setData] = useState<any>(null);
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
          Minimum Required: ₹{Number(w?.minimum_balance || 500).toFixed(0)} {w?.low_balance_alert ? "• LOW BALANCE" : "• Healthy"}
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

      <Text style={styles.sectionTitle}>Complete Wallet Ledger</Text>
      {(data?.transactions || []).map((t: any) => (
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
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 32 },
  walletCard: { backgroundColor: "#0F172A", borderRadius: 16, padding: 20, marginBottom: 14 },
  walletLabel: { color: "#94A3B8", fontSize: 12, fontWeight: "700" },
  walletBalance: { color: "#FFFFFF", fontSize: 32, fontWeight: "900", marginTop: 6 },
  walletSub: { color: "#A5B4FC", fontSize: 12, marginTop: 6 },
  row: { flexDirection: "row", gap: 10, marginBottom: 18 },
  statBox: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "#E2E8F0" },
  statLabel: { fontSize: 11, color: "#64748B", fontWeight: "700" },
  statVal: { fontSize: 18, fontWeight: "800", color: "#0F172A", marginTop: 4 },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A", marginBottom: 10 },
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
  credit: { color: "#059669" },
  debit: { color: "#E11D48" },
  txnBal: { fontSize: 11, color: "#64748B", marginTop: 2 },
});
