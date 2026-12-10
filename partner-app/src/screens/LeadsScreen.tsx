import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest, getCachedJson, setCachedJson } from "../api/client";
import { OMAA_THEME } from "../theme";

export default function LeadsScreen({
  onLeadAccepted,
  onOpenLeadPopup,
}: {
  onLeadAccepted: () => void;
  onOpenLeadPopup?: (lead: any) => void;
}) {
  const [tab, setTab] = useState<"new" | "accepted" | "rejected">("new");
  const [leads, setLeads] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (silent = false) => {
    const cacheKey = `leads_${tab}`;
    const cached = await getCachedJson<any[]>(cacheKey);
    if (cached) {
      setLeads(cached);
    } else if (!silent) {
      setRefreshing(true);
    }
    try {
      const res = await apiRequest(`/partner/leads?tab=${tab}`);
      const nextLeads = res.leads || [];
      setLeads(nextLeads);
      setCachedJson(cacheKey, nextLeads);
    } catch (e: any) {
      if (!cached) Alert.alert("Error", e.message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, [tab]);

  const openMap = (b: any) => {
    const url =
      b.customer_lat && b.customer_lng
        ? `https://www.google.com/maps/search/?api=1&query=${b.customer_lat},${b.customer_lng}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.address || "")}`;
    Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerStrip}>
        <Text style={styles.headerTitle}>Service Leads</Text>
        <Text style={styles.headerSub}>Tap any active lead to slide & accept</Text>
      </View>

      <View style={styles.tabs}>
        {(["new", "accepted", "rejected"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} />}
      >
        {leads.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="notifications-off-outline" size={40} color={OMAA_THEME.textMuted} />
            <Text style={styles.emptyTitle}>No {tab} leads right now</Text>
            <Text style={styles.emptySub}>Pull down to refresh or stay Online on Home.</Text>
          </View>
        ) : (
          leads.map((item) => (
            <View key={item.dispatch_id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.orderId}>{item.booking.customer_name}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.booking.service_category}</Text>
                </View>
              </View>

              <Text style={styles.detailText}>
                {item.service_details || item.booking.customer_problem || item.booking.service_category}
              </Text>

              <TouchableOpacity style={styles.infoRow} onPress={() => openMap(item.booking)}>
                <Ionicons name="location" size={15} color={OMAA_THEME.primaryBlue} />
                <Text style={styles.addressLink}>{item.booking.address}</Text>
              </TouchableOpacity>

              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={15} color={OMAA_THEME.textSecondary} />
                <Text style={styles.meta}>{item.booking.booking_date} • {item.booking.time_slot}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.visitTag}>Visit Charge: ₹{Math.round(Number(item.visit_charge ?? 149))}</Text>
              </View>

              {tab === "new" && item.seconds_remaining > 0 && (
                <TouchableOpacity
                  style={styles.acceptPopupBtn}
                  onPress={() => onOpenLeadPopup?.(item)}
                >
                  <Ionicons name="call" size={16} color={OMAA_THEME.white} />
                  <Text style={styles.btnText}>
                    Open Lead & Slide to Accept ({item.seconds_remaining}s)
                  </Text>
                </TouchableOpacity>
              )}

              {tab === "accepted" && (
                <TouchableOpacity style={styles.goJobsBtn} onPress={onLeadAccepted}>
                  <Text style={styles.goJobsText}>Go to My Jobs →</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  headerStrip: {
    backgroundColor: OMAA_THEME.white,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  headerTitle: { fontSize: 20, fontWeight: "900", color: OMAA_THEME.brandBlue },
  headerSub: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 2 },
  tabs: { flexDirection: "row", padding: 12, gap: 8, backgroundColor: OMAA_THEME.white, borderBottomWidth: 1, borderColor: OMAA_THEME.border },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: "center", backgroundColor: OMAA_THEME.surfaceMuted },
  tabBtnActive: { backgroundColor: OMAA_THEME.brandBlue },
  tabText: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.textSecondary },
  tabTextActive: { color: OMAA_THEME.white },
  list: { padding: 14, paddingBottom: 32 },
  emptyBox: { alignItems: "center", marginTop: 56, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: OMAA_THEME.textPrimary, marginTop: 12 },
  emptySub: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 6, textAlign: "center" },
  card: { backgroundColor: OMAA_THEME.white, borderRadius: 16, padding: 15, marginBottom: 12, borderWidth: 1, borderColor: OMAA_THEME.border },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontWeight: "900", fontSize: 16, color: OMAA_THEME.textPrimary },
  badge: { backgroundColor: OMAA_THEME.softBlueBg, borderColor: OMAA_THEME.softBlueBorder, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 },
  badgeText: { color: OMAA_THEME.brandBlue, fontWeight: "700", fontSize: 11 },
  detailText: { fontSize: 13, color: OMAA_THEME.textSecondary, marginTop: 4, fontWeight: "600" },
  infoRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, marginTop: 6 },
  addressLink: { fontSize: 12, color: OMAA_THEME.primaryBlue, fontWeight: "600", flex: 1 },
  meta: { fontSize: 12, color: OMAA_THEME.textSecondary, flex: 1 },
  visitTag: { fontSize: 12, fontWeight: "800", color: OMAA_THEME.brandBlue, marginTop: 2 },
  acceptPopupBtn: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: OMAA_THEME.softGreen,
    borderRadius: 12,
    paddingVertical: 13,
    marginTop: 12,
  },
  btnText: { color: OMAA_THEME.white, fontWeight: "800", fontSize: 13 },
  goJobsBtn: { marginTop: 10, alignSelf: "flex-start" },
  goJobsText: { color: OMAA_THEME.brandBlue, fontWeight: "800", fontSize: 13 },
});
