import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Switch, RefreshControl, Alert } from "react-native";
import { apiRequest } from "../api/client";

export default function HomeScreen({ partner }: { partner: any }) {
  const [dash, setDash] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    try {
      const res = await apiRequest("/partner/dashboard");
      setDash(res.dashboard);
    } catch (e: any) {
      if (e.code !== "PARTNER_NOT_VERIFIED") {
        Alert.alert("Dashboard Error", e.message);
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleAvailability = async (val: boolean) => {
    try {
      await apiRequest("/partner/availability", { method: "PATCH", body: { is_available: val } });
      setDash((prev: any) => (prev ? { ...prev, is_available: val } : prev));
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  if (partner?.kyc_status !== "APPROVED" || !partner?.is_active) {
    return (
      <View style={styles.pendingBox}>
        <Text style={styles.pendingTitle}>KYC Verification Pending</Text>
        <Text style={styles.pendingText}>
          Status: {partner?.kyc_status || "PENDING"}. Once OMAA Super Admin verifies your documents and bank details, your Partner Dashboard & Leads will unlock automatically.
        </Text>
      </View>
    );
  }

  const kpis = dash
    ? [
        { label: "Total Leads", val: dash.total_leads },
        { label: "New Leads", val: dash.new_leads, highlight: true },
        { label: "Accepted Jobs", val: dash.accepted_jobs },
        { label: "Today's Jobs", val: dash.todays_jobs },
        { label: "Pending Jobs", val: dash.pending_jobs },
        { label: "Completed Jobs", val: dash.completed_jobs },
        { label: "Rejected Leads", val: dash.rejected_leads },
        { label: "Total Earnings", val: `₹${Number(dash.total_earnings).toFixed(0)}` },
        { label: "Acceptance Comm.", val: `₹${Number(dash.acceptance_commission).toFixed(0)}` },
        { label: "Completion Comm.", val: `₹${Number(dash.completion_commission).toFixed(0)}` },
        { label: "Wallet Balance", val: `₹${Number(dash.wallet_balance).toFixed(0)}` },
        { label: "Partner Rating", val: `${Number(dash.partner_rating).toFixed(1)} ★` },
      ]
    : [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={styles.headerCard}>
        <View>
          <Text style={styles.greeting}>Hello, {partner?.full_name}</Text>
          <Text style={styles.sub}>{partner?.partner_code} • {dash?.is_available ? "Online & Receiving Leads" : "Offline"}</Text>
        </View>
        <Switch
          value={Boolean(dash?.is_available)}
          onValueChange={toggleAvailability}
          trackColor={{ false: "#475569", true: "#10B981" }}
        />
      </View>

      {dash?.low_balance_alert && (
        <View style={styles.alertBanner}>
          <Text style={styles.alertTitle}>Low Wallet Balance Alert</Text>
          <Text style={styles.alertText}>
            Balance ₹{Number(dash.wallet_balance).toFixed(0)} is below minimum ₹{Number(dash.min_wallet_balance).toFixed(0)}. Contact Super Admin to recharge.
          </Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Partner Performance Overview</Text>
      <View style={styles.grid}>
        {kpis.map((k, idx) => (
          <View key={idx} style={[styles.kpiCard, k.highlight && styles.kpiHighlight]}>
            <Text style={[styles.kpiLabel, k.highlight && { color: "#E0E7FF" }]}>{k.label}</Text>
            <Text style={[styles.kpiValue, k.highlight && { color: "#FFFFFF" }]}>{k.val}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 32 },
  headerCard: {
    backgroundColor: "#0F172A",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  greeting: { color: "#FFFFFF", fontSize: 18, fontWeight: "800" },
  sub: { color: "#94A3B8", fontSize: 12, marginTop: 4 },
  alertBanner: { backgroundColor: "#FEF2F2", borderColor: "#FECACA", borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 14 },
  alertTitle: { color: "#B91C1C", fontWeight: "800", fontSize: 13 },
  alertText: { color: "#991B1B", fontSize: 12, marginTop: 2 },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A", marginBottom: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  kpiCard: {
    width: "48.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  kpiHighlight: { backgroundColor: "#4F46E5", borderColor: "#4F46E5" },
  kpiLabel: { fontSize: 11, fontWeight: "700", color: "#64748B" },
  kpiValue: { fontSize: 20, fontWeight: "800", color: "#0F172A", marginTop: 6 },
  pendingBox: { flex: 1, justifyContent: "center", alignItems: "center", padding: 28, backgroundColor: "#F8FAFC" },
  pendingTitle: { fontSize: 20, fontWeight: "800", color: "#0F172A", marginBottom: 10 },
  pendingText: { fontSize: 14, color: "#475569", textAlign: "center", lineHeight: 20 },
});
