import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, Switch, RefreshControl, Alert, TouchableOpacity, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest, getCachedJson, setCachedJson } from "../api/client";
import { OMAA_THEME } from "../theme";

export default function HomeScreen({
  partner,
  onNavigateTab,
  onOpenProfileSection,
}: {
  partner: any;
  onNavigateTab?: (tab: "home" | "leads" | "jobs" | "earnings" | "profile") => void;
  onOpenProfileSection?: (sec: "calendar" | "ratecard" | "notifications" | "qr") => void;
}) {
  const [dash, setDash] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await apiRequest("/partner/dashboard");
      setDash(res.dashboard);
      setCachedJson("dashboard", res.dashboard);
    } catch (e: any) {
      if (!silent && e.code !== "PARTNER_NOT_VERIFIED") {
        Alert.alert("Dashboard Error", e.message);
      }
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  useEffect(() => {
    getCachedJson("dashboard").then((cached) => {
      if (cached) {
        setDash(cached);
        load(true);
      } else {
        load(false);
      }
    });
  }, []);

  const toggleAvailability = async (val: boolean) => {
    try {
      await apiRequest("/partner/availability", { method: "PATCH", body: { is_available: val } });
      setDash((prev: any) => (prev ? { ...prev, is_available: val } : prev));
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  if (false && (partner?.kyc_status !== "APPROVED" || !partner?.is_active)) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.pendingBox}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        <View style={styles.pendingCard}>
          <Image source={require("../../assets/logoomaa.webp")} style={styles.pendingLogo} resizeMode="contain" />
          <View style={styles.pendingIconWrap}>
            <Ionicons name="time-outline" size={34} color={OMAA_THEME.brandBlue} />
          </View>
          <Text style={styles.pendingTitle}>KYC Verification Under Review</Text>
          <Text style={styles.pendingBadge}>Status: {partner?.kyc_status || "PENDING"}</Text>
          <Text style={styles.pendingText}>
            OMAA Super Admin is reviewing your documents and bank details. Once approved, Leads, Jobs, Rate Card, and Wallet will activate automatically.
          </Text>
          <TouchableOpacity style={styles.refreshBtn} onPress={() => load()}>
            <Ionicons name="refresh" size={16} color={OMAA_THEME.white} />
            <Text style={styles.refreshBtnText}>Check Approval Status</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  const primaryKpis = dash
    ? [
        { label: "New Leads", val: dash.new_leads, icon: "flash" as const, tone: "blue" as const, tab: "leads" as const },
        { label: "Today's Jobs", val: dash.todays_jobs, icon: "today" as const, tone: "white" as const, tab: "jobs" as const },
        { label: "Accepted Jobs", val: dash.accepted_jobs, icon: "checkmark-circle" as const, tone: "white" as const, tab: "jobs" as const },
        { label: "Pending Jobs", val: dash.pending_jobs, icon: "hourglass" as const, tone: "white" as const, tab: "jobs" as const },
        { label: "Completed Jobs", val: dash.completed_jobs, icon: "shield-checkmark" as const, tone: "green" as const, tab: "jobs" as const },
        { label: "Wallet Balance", val: `₹${Number(dash.wallet_balance).toFixed(0)}`, icon: "wallet" as const, tone: "green" as const, tab: "earnings" as const },
      ]
    : [];

  const secondaryKpis = dash
    ? [
        { label: "Total Leads", val: dash.total_leads },
        { label: "Rejected Leads", val: dash.rejected_leads },
        { label: "Total Earnings", val: `₹${Number(dash.total_earnings).toFixed(0)}` },
        { label: "Acceptance Comm.", val: `₹${Number(dash.acceptance_commission).toFixed(0)}` },
        { label: "Completion Comm.", val: `₹${Number(dash.completion_commission).toFixed(0)}` },
        { label: "Partner Rating", val: `${Number(dash.partner_rating).toFixed(1)} ★` },
      ]
    : [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Top White Header Bar with Original OMAA Logo + Notification Bell */}
      <View style={styles.topBar}>
        <View style={styles.topLogoRow}>
          <Image source={require("../../assets/logoomaa.webp")} style={styles.topLogo} resizeMode="contain" />
          <View style={styles.verifiedTag}>
            <Ionicons name="checkmark-circle" size={12} color={OMAA_THEME.softGreenDark} />
            <Text style={styles.verifiedTagText}>VERIFIED</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.bellBtn}
          onPress={() => onOpenProfileSection?.("notifications")}
        >
          <Ionicons name="notifications-outline" size={20} color={OMAA_THEME.brandBlue} />
        </TouchableOpacity>
      </View>

      {/* Hero Premium Blue Partner Status & Earnings Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={styles.heroGreeting}>Namaste, {partner?.full_name}</Text>
            <Text style={styles.heroCode}>{partner?.partner_code} • {partner?.service_area || "OMAA Partner"}</Text>
          </View>
          <View style={[styles.statusPill, dash?.is_available ? styles.statusOnline : styles.statusOffline]}>
            <Switch
              value={Boolean(dash?.is_available)}
              onValueChange={toggleAvailability}
              trackColor={{ false: "#64748B", true: OMAA_THEME.softGreen }}
              thumbColor={OMAA_THEME.white}
            />
            <Text style={styles.statusText}>{dash?.is_available ? "ONLINE" : "OFFLINE"}</Text>
          </View>
        </View>

        <View style={styles.heroDivider} />

        <View style={styles.heroBottomRow}>
          <TouchableOpacity style={styles.heroStat} onPress={() => onNavigateTab?.("earnings")}>
            <Text style={styles.heroStatLabel}>Total Earnings</Text>
            <Text style={styles.heroStatValue}>₹{Number(dash?.total_earnings || 0).toFixed(0)}</Text>
          </TouchableOpacity>
          <View style={styles.heroVertLine} />
          <TouchableOpacity style={styles.heroStat} onPress={() => onNavigateTab?.("earnings")}>
            <Text style={styles.heroStatLabel}>Wallet Balance</Text>
            <Text style={[styles.heroStatValue, { color: "#6EE7B7" }]}>
              ₹{Number(dash?.wallet_balance || 0).toFixed(0)}
            </Text>
          </TouchableOpacity>
          <View style={styles.heroVertLine} />
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Rating</Text>
            <Text style={styles.heroStatValue}>{Number(dash?.partner_rating || 5).toFixed(1)} ★</Text>
          </View>
        </View>
      </View>

      {dash?.low_balance_alert && (
        <TouchableOpacity style={styles.alertBanner} onPress={() => onNavigateTab?.("earnings")}>
          <Ionicons name="warning" size={18} color={OMAA_THEME.rose} />
          <View style={{ flex: 1 }}>
            <Text style={styles.alertTitle}>Low Wallet Balance</Text>
            <Text style={styles.alertText}>
              Balance ₹{Number(dash.wallet_balance).toFixed(0)} is below ₹{Number(dash.min_wallet_balance).toFixed(0)}. Recharge via Admin to keep receiving leads.
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Primary Dashboard Cards */}
      <Text style={styles.sectionTitle}>Job & Lead Summary</Text>
      <View style={styles.grid}>
        {primaryKpis.map((k, idx) => {
          const isBlue = k.tone === "blue";
          const isGreen = k.tone === "green";
          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.85}
              onPress={() => onNavigateTab?.(k.tab)}
              style={[
                styles.kpiCard,
                isBlue && styles.kpiBlue,
                isGreen && styles.kpiGreen,
              ]}
            >
              <View style={styles.kpiTop}>
                <View style={[styles.kpiIconBox, isBlue && styles.kpiIconBoxBlue, isGreen && styles.kpiIconBoxGreen]}>
                  <Ionicons
                    name={k.icon}
                    size={16}
                    color={isBlue ? OMAA_THEME.white : isGreen ? OMAA_THEME.softGreenDark : OMAA_THEME.brandBlue}
                  />
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={isBlue ? "#C7D2FE" : OMAA_THEME.textMuted}
                />
              </View>
              <Text style={[styles.kpiValue, isBlue && { color: OMAA_THEME.white }, isGreen && { color: OMAA_THEME.softGreenDark }]}>
                {k.val}
              </Text>
              <Text style={[styles.kpiLabel, isBlue && { color: "#E0E7FF" }]}>{k.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Quick Tools Bar (Urban Company Style) */}
      <Text style={styles.sectionTitle}>Quick Partner Tools</Text>
      <View style={styles.toolsRow}>
        {[
          { label: "Availability", icon: "calendar-outline" as const, sec: "calendar" as const },
          { label: "Rate Card", icon: "pricetags-outline" as const, sec: "ratecard" as const },
          { label: "Alerts", icon: "notifications-outline" as const, sec: "notifications" as const },
          { label: "Review QR", icon: "qr-code-outline" as const, sec: "qr" as const },
        ].map((t) => (
          <TouchableOpacity
            key={t.sec}
            style={styles.toolBtn}
            onPress={() => onOpenProfileSection?.(t.sec)}
          >
            <View style={styles.toolIconWrap}>
              <Ionicons name={t.icon} size={20} color={OMAA_THEME.brandBlue} />
            </View>
            <Text style={styles.toolLabel}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Secondary Performance Metrics */}
      <Text style={styles.sectionTitle}>Commission & Performance</Text>
      <View style={styles.secondaryCard}>
        {secondaryKpis.map((item, idx) => (
          <View key={idx} style={[styles.secRow, idx === secondaryKpis.length - 1 && { borderBottomWidth: 0 }]}>
            <Text style={styles.secLabel}>{item.label}</Text>
            <Text style={styles.secVal}>{item.val}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  content: { padding: 16, paddingBottom: 32 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: OMAA_THEME.white,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
    marginBottom: 14,
  },
  topLogoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  topLogo: { width: 112, height: 34 },
  verifiedTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: OMAA_THEME.softGreenBg,
    borderColor: OMAA_THEME.softGreenBorder,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  verifiedTagText: { fontSize: 10, fontWeight: "800", color: OMAA_THEME.softGreenDark },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: OMAA_THEME.softBlueBg,
    justifyContent: "center",
    alignItems: "center",
  },
  heroCard: {
    backgroundColor: OMAA_THEME.brandBlue,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    shadowColor: OMAA_THEME.brandBlue,
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 4,
  },
  heroTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroGreeting: { color: OMAA_THEME.white, fontSize: 18, fontWeight: "800" },
  heroCode: { color: "#C7D2FE", fontSize: 12, marginTop: 3, fontWeight: "600" },
  statusPill: {
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusOnline: { backgroundColor: "rgba(16,185,129,0.18)", borderColor: "rgba(16,185,129,0.5)" },
  statusOffline: { backgroundColor: "rgba(255,255,255,0.1)", borderColor: "rgba(255,255,255,0.2)" },
  statusText: { color: OMAA_THEME.white, fontSize: 9, fontWeight: "900", marginTop: 2, letterSpacing: 0.5 },
  heroDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.14)", marginVertical: 14 },
  heroBottomRow: { flexDirection: "row", alignItems: "center" },
  heroStat: { flex: 1, alignItems: "center" },
  heroStatLabel: { color: "#C7D2FE", fontSize: 11, fontWeight: "600" },
  heroStatValue: { color: OMAA_THEME.white, fontSize: 18, fontWeight: "900", marginTop: 3 },
  heroVertLine: { width: 1, height: 28, backgroundColor: "rgba(255,255,255,0.16)" },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: OMAA_THEME.roseBg,
    borderColor: OMAA_THEME.roseBorder,
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  alertTitle: { color: OMAA_THEME.rose, fontWeight: "800", fontSize: 13 },
  alertText: { color: "#991B1B", fontSize: 11, marginTop: 2 },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: OMAA_THEME.textPrimary, marginBottom: 10, marginTop: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", marginBottom: 6 },
  kpiCard: {
    width: "48.5%",
    backgroundColor: OMAA_THEME.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  kpiBlue: { backgroundColor: OMAA_THEME.brandBlue, borderColor: OMAA_THEME.brandBlue },
  kpiGreen: { backgroundColor: OMAA_THEME.softGreenBg, borderColor: OMAA_THEME.softGreenBorder },
  kpiTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kpiIconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: OMAA_THEME.softBlueBg,
    justifyContent: "center",
    alignItems: "center",
  },
  kpiIconBoxBlue: { backgroundColor: "rgba(255,255,255,0.18)" },
  kpiIconBoxGreen: { backgroundColor: OMAA_THEME.white },
  kpiValue: { fontSize: 22, fontWeight: "900", color: OMAA_THEME.textPrimary, marginTop: 10 },
  kpiLabel: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.textSecondary, marginTop: 2 },
  toolsRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginBottom: 16 },
  toolBtn: {
    flex: 1,
    backgroundColor: OMAA_THEME.white,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  toolIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: OMAA_THEME.softBlueBg,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 6,
  },
  toolLabel: { fontSize: 11, fontWeight: "700", color: OMAA_THEME.textPrimary },
  secondaryCard: {
    backgroundColor: OMAA_THEME.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  secRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: OMAA_THEME.surfaceMuted,
  },
  secLabel: { fontSize: 13, fontWeight: "600", color: OMAA_THEME.textSecondary },
  secVal: { fontSize: 14, fontWeight: "800", color: OMAA_THEME.textPrimary },
  pendingBox: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: OMAA_THEME.canvas },
  pendingCard: {
    backgroundColor: OMAA_THEME.white,
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
    width: "100%",
  },
  pendingLogo: { width: 140, height: 48, marginBottom: 16 },
  pendingIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: OMAA_THEME.softBlueBg,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  pendingTitle: { fontSize: 19, fontWeight: "800", color: OMAA_THEME.textPrimary, marginBottom: 8, textAlign: "center" },
  pendingBadge: {
    backgroundColor: OMAA_THEME.amberBg,
    color: OMAA_THEME.amber,
    fontWeight: "800",
    fontSize: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  pendingText: { fontSize: 13, color: OMAA_THEME.textSecondary, textAlign: "center", lineHeight: 20, marginBottom: 18 },
  refreshBtn: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    backgroundColor: OMAA_THEME.brandBlue,
    borderRadius: 12,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  refreshBtnText: { color: OMAA_THEME.white, fontWeight: "800", fontSize: 13 },
});
