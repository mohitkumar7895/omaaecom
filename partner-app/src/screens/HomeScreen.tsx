import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Switch, RefreshControl, Alert, TouchableOpacity } from "react-native";
import { apiRequest } from "../api/client";

export default function HomeScreen({
  partner,
  onNavigateTab,
}: {
  partner: any;
  onNavigateTab?: (tab: "home" | "leads" | "jobs" | "earnings" | "profile") => void;
}) {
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
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.pendingBox}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        <View style={styles.pendingCard}>
          <Text style={styles.pendingIcon}>⏳</Text>
          <Text style={styles.pendingTitle}>KYC Verification Under Review</Text>
          <Text style={styles.pendingBadge}>Status: {partner?.kyc_status || "PENDING"}</Text>
          <Text style={styles.pendingText}>
            OMAA Super Admin will verify your identity documents and bank details shortly. Once approved, your Leads, My Jobs, Rate Card, and Wallet will activate automatically.
          </Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={load}>
            <Text style={styles.refreshBtnText}>Check Approval Status</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  const kpis = dash
    ? [
        { label: "New Leads", val: dash.new_leads, highlight: true, tab: "leads" as const },
        { label: "Today's Jobs", val: dash.todays_jobs, tab: "jobs" as const },
        { label: "Accepted Jobs", val: dash.accepted_jobs, tab: "jobs" as const },
        { label: "Pending Jobs", val: dash.pending_jobs, tab: "jobs" as const },
        { label: "Completed Jobs", val: dash.completed_jobs, tab: "jobs" as const },
        { label: "Total Leads", val: dash.total_leads, tab: "leads" as const },
        { label: "Rejected Leads", val: dash.rejected_leads, tab: "leads" as const },
        { label: "Wallet Balance", val: `₹${Number(dash.wallet_balance).toFixed(0)}`, tab: "earnings" as const },
        { label: "Total Earnings", val: `₹${Number(dash.total_earnings).toFixed(0)}`, tab: "earnings" as const },
        { label: "Acceptance Comm.", val: `₹${Number(dash.acceptance_commission).toFixed(0)}`, tab: "earnings" as const },
        { label: "Completion Comm.", val: `₹${Number(dash.completion_commission).toFixed(0)}`, tab: "earnings" as const },
        { label: "Partner Rating", val: `${Number(dash.partner_rating).toFixed(1)} ★`, tab: "profile" as const },
      ]
    : [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
    >
      <View style={styles.headerCard}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={styles.brandTag}>OMAA PARTNER 2.0</Text>
          <Text style={styles.greeting}>Hello, {partner?.full_name}</Text>
          <Text style={styles.sub}>
            {partner?.partner_code} • {dash?.is_available ? "🟢 Online & Receiving Leads" : "⚪ Offline"}
          </Text>
        </View>
        <View style={styles.switchWrap}>
          <Switch
            value={Boolean(dash?.is_available)}
            onValueChange={toggleAvailability}
            trackColor={{ false: "#475569", true: "#10B981" }}
            thumbColor="#FFFFFF"
          />
          <Text style={styles.switchLbl}>{dash?.is_available ? "ONLINE" : "OFFLINE"}</Text>
        </View>
      </View>

      {dash?.low_balance_alert && (
        <TouchableOpacity style={styles.alertBanner} onPress={() => onNavigateTab?.("earnings")}>
          <Text style={styles.alertTitle}>⚠️ Low Wallet Balance Alert</Text>
          <Text style={styles.alertText}>
            Balance ₹{Number(dash.wallet_balance).toFixed(0)} is below minimum ₹{Number(dash.min_wallet_balance).toFixed(0)}. Contact Admin to recharge.
          </Text>
        </TouchableOpacity>
      )}

      <Text style={styles.sectionTitle}>Partner Dashboard (12 Live Metrics)</Text>
      <View style={styles.grid}>
        {kpis.map((k, idx) => (
          <TouchableOpacity
            key={idx}
            activeOpacity={0.8}
            onPress={() => onNavigateTab?.(k.tab)}
            style={[styles.kpiCard, k.highlight && styles.kpiHighlight]}
          >
            <Text style={[styles.kpiLabel, k.highlight && { color: "#E0E7FF" }]}>{k.label}</Text>
            <Text style={[styles.kpiValue, k.highlight && { color: "#FFFFFF" }]}>{k.val}</Text>
          </TouchableOpacity>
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
    borderRadius: 18,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  brandTag: { color: "#818CF8", fontSize: 10, fontWeight: "900", letterSpacing: 1, marginBottom: 4 },
  greeting: { color: "#FFFFFF", fontSize: 19, fontWeight: "800" },
  sub: { color: "#CBD5E1", fontSize: 12, marginTop: 4 },
  switchWrap: { alignItems: "center" },
  switchLbl: { color: "#94A3B8", fontSize: 10, fontWeight: "800", marginTop: 4 },
  alertBanner: { backgroundColor: "#FEF2F2", borderColor: "#FECACA", borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 14 },
  alertTitle: { color: "#B91C1C", fontWeight: "800", fontSize: 13 },
  alertText: { color: "#991B1B", fontSize: 12, marginTop: 3 },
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
  kpiValue: { fontSize: 21, fontWeight: "900", color: "#0F172A", marginTop: 6 },
  pendingBox: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "#F8FAFC" },
  pendingCard: { backgroundColor: "#FFFFFF", borderRadius: 20, padding: 24, alignItems: "center", borderWidth: 1, borderColor: "#E2E8F0", width: "100%" },
  pendingIcon: { fontSize: 40, marginBottom: 10 },
  pendingTitle: { fontSize: 19, fontWeight: "800", color: "#0F172A", marginBottom: 8, textAlign: "center" },
  pendingBadge: { backgroundColor: "#FEF3C7", color: "#B45309", fontWeight: "800", fontSize: 12, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, marginBottom: 12 },
  pendingText: { fontSize: 13, color: "#475569", textAlign: "center", lineHeight: 20, marginBottom: 18 },
  refreshBtn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingHorizontal: 22, paddingVertical: 12 },
  refreshBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
});
