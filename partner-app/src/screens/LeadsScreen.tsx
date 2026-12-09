import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Vibration,
  Alert,
  RefreshControl,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../api/client";
import { OMAA_THEME } from "../theme";

const REJECT_REASONS = [
  "Busy on another job",
  "Location too far",
  "Slot already booked",
  "Tools/Parts unavailable",
];

export default function LeadsScreen({ onLeadAccepted }: { onLeadAccepted: () => void }) {
  const [tab, setTab] = useState<"new" | "accepted" | "rejected">("new");
  const [leads, setLeads] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [incomingLead, setIncomingLead] = useState<any | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [rejectTargetId, setRejectTargetId] = useState<number | null>(null);

  const load = async () => {
    setRefreshing(true);
    try {
      const res = await apiRequest(`/partner/leads?tab=${tab}`);
      const list = res.leads || [];
      setLeads(list);
      if (tab === "new" && list.length > 0 && !incomingLead) {
        const first = list[0];
        if (first.seconds_remaining > 0) {
          setIncomingLead(first);
          setCountdown(first.seconds_remaining);
          Vibration.vibrate([0, 400, 200, 400]);
          apiRequest(`/partner/leads/${first.dispatch_id}/delivered`, { method: "POST" }).catch(() => {});
        }
      }
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, [tab]);

  useEffect(() => {
    if (!incomingLead || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          setIncomingLead(null);
          load();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [incomingLead, countdown]);

  const handleAccept = async (dispatchId: number) => {
    try {
      const res = await apiRequest(`/partner/leads/${dispatchId}/accept`, { method: "POST" });
      setIncomingLead(null);
      Alert.alert(
        "Lead Accepted!",
        `Acceptance commission ₹${Number(res.acceptance_commission_deducted || 0).toFixed(2)} deducted. Wallet: ₹${Number(res.wallet_balance).toFixed(2)}`
      );
      onLeadAccepted();
      load();
    } catch (e: any) {
      Alert.alert("Cannot Accept Lead", e.message);
    }
  };

  const confirmReject = async (dispatchId: number, reason: string) => {
    try {
      await apiRequest(`/partner/leads/${dispatchId}/reject`, {
        method: "POST",
        body: { reason },
      });
      setRejectTargetId(null);
      setIncomingLead(null);
      load();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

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
        <Text style={styles.headerSub}>Accept incoming jobs before timer expires</Text>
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
                <Text style={styles.orderId}>Booking #{item.booking.order_id}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.booking.service_category}</Text>
                </View>
              </View>
              <Text style={styles.customer}>{item.booking.customer_name}</Text>

              <TouchableOpacity style={styles.infoRow} onPress={() => openMap(item.booking)}>
                <Ionicons name="location" size={15} color={OMAA_THEME.primaryBlue} />
                <Text style={styles.addressLink}>{item.booking.address}</Text>
              </TouchableOpacity>

              <View style={styles.infoRow}>
                <Ionicons name="calendar-outline" size={15} color={OMAA_THEME.textSecondary} />
                <Text style={styles.meta}>{item.booking.booking_date} • {item.booking.time_slot}</Text>
              </View>

              {item.booking.customer_problem ? (
                <View style={styles.infoRow}>
                  <Ionicons name="construct-outline" size={15} color={OMAA_THEME.textSecondary} />
                  <Text style={styles.meta}>Problem: {item.booking.customer_problem}</Text>
                </View>
              ) : null}

              {item.booking.admin_instructions ? (
                <View style={styles.adminNote}>
                  <Text style={styles.adminNoteText}>Admin Note: {item.booking.admin_instructions}</Text>
                </View>
              ) : null}

              <View style={styles.privacyRow}>
                <Ionicons name="lock-closed" size={12} color={OMAA_THEME.textMuted} />
                <Text style={styles.privacyTag}>Customer mobile hidden — OMAA Admin manages calls</Text>
              </View>

              {tab === "new" && item.seconds_remaining > 0 && (
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.rejectBtn} onPress={() => setRejectTargetId(item.dispatch_id)}>
                    <Text style={styles.rejectBtnText}>Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAccept(item.dispatch_id)}>
                    <Text style={styles.btnText}>Accept ({item.seconds_remaining}s)</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* Reject Reason Picker Modal */}
      <Modal visible={Boolean(rejectTargetId)} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.reasonModal}>
            <Text style={styles.reasonTitle}>Select Rejection Reason</Text>
            {REJECT_REASONS.map((r) => (
              <TouchableOpacity
                key={r}
                style={styles.reasonOption}
                onPress={() => rejectTargetId && confirmReject(rejectTargetId, r)}
              >
                <Text style={styles.reasonOptionText}>{r}</Text>
                <Ionicons name="chevron-forward" size={16} color={OMAA_THEME.textMuted} />
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.cancelReasonBtn} onPress={() => setRejectTargetId(null)}>
              <Text style={styles.cancelReasonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Full-Screen Incoming Lead Bell Modal (OMAA Blue + Soft Green) */}
      <Modal visible={Boolean(incomingLead)} animationType="slide" transparent={false}>
        <View style={styles.modalScreen}>
          <View style={styles.bellBadge}>
            <Ionicons name="notifications" size={20} color={OMAA_THEME.softGreenDark} />
            <Text style={styles.bellTitle}>INCOMING SERVICE LEAD</Text>
          </View>
          <View style={styles.timerCircle}>
            <Text style={styles.timerText}>{countdown}s</Text>
            <Text style={styles.timerSub}>LEFT</Text>
          </View>
          {incomingLead && (
            <View style={styles.modalCard}>
              <Text style={styles.modalCategory}>{incomingLead.booking.service_category}</Text>
              <Text style={styles.modalOrder}>
                Booking #{incomingLead.booking.order_id} • {incomingLead.booking.customer_name}
              </Text>
              <Text style={styles.modalDetail}>📍 {incomingLead.booking.address}</Text>
              <Text style={styles.modalDetail}>
                🕒 {incomingLead.booking.booking_date} • {incomingLead.booking.time_slot}
              </Text>
              {incomingLead.booking.customer_problem ? (
                <Text style={styles.modalDetail}>🔧 {incomingLead.booking.customer_problem}</Text>
              ) : null}
            </View>
          )}
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.rejectBtn, { paddingVertical: 16, backgroundColor: OMAA_THEME.rose, borderWidth: 0 }]}
              onPress={() => incomingLead && setRejectTargetId(incomingLead.dispatch_id)}
            >
              <Text style={[styles.btnText, { fontSize: 16 }]}>REJECT</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.acceptBtn, { paddingVertical: 16 }]}
              onPress={() => incomingLead && handleAccept(incomingLead.dispatch_id)}
            >
              <Text style={[styles.btnText, { fontSize: 16 }]}>ACCEPT LEAD</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  orderId: { fontWeight: "800", fontSize: 14, color: OMAA_THEME.brandBlue },
  badge: { backgroundColor: OMAA_THEME.softBlueBg, borderColor: OMAA_THEME.softBlueBorder, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8 },
  badgeText: { color: OMAA_THEME.brandBlue, fontWeight: "700", fontSize: 11 },
  customer: { fontSize: 16, fontWeight: "800", color: OMAA_THEME.textPrimary, marginTop: 8, marginBottom: 4 },
  infoRow: { flexDirection: "row", alignItems: "flex-start", gap: 6, marginTop: 5 },
  addressLink: { fontSize: 12, color: OMAA_THEME.primaryBlue, fontWeight: "600", flex: 1 },
  meta: { fontSize: 12, color: OMAA_THEME.textSecondary, flex: 1 },
  adminNote: { backgroundColor: OMAA_THEME.amberBg, padding: 9, borderRadius: 8, marginTop: 8 },
  adminNoteText: { fontSize: 12, color: OMAA_THEME.amber, fontWeight: "700" },
  privacyRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 10 },
  privacyTag: { fontSize: 11, color: OMAA_THEME.textMuted, fontWeight: "600" },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  acceptBtn: { flex: 1.3, backgroundColor: OMAA_THEME.softGreen, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  rejectBtn: { flex: 1, backgroundColor: OMAA_THEME.roseBg, borderColor: OMAA_THEME.roseBorder, borderWidth: 1, borderRadius: 12, paddingVertical: 13, alignItems: "center" },
  rejectBtnText: { color: OMAA_THEME.rose, fontWeight: "800", fontSize: 13 },
  btnText: { color: OMAA_THEME.white, fontWeight: "800", fontSize: 13 },
  overlay: { flex: 1, backgroundColor: "rgba(15,23,42,0.65)", justifyContent: "center", padding: 24 },
  reasonModal: { backgroundColor: OMAA_THEME.white, borderRadius: 18, padding: 18 },
  reasonTitle: { fontSize: 16, fontWeight: "800", color: OMAA_THEME.textPrimary, marginBottom: 12 },
  reasonOption: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderColor: OMAA_THEME.surfaceMuted },
  reasonOptionText: { fontSize: 14, fontWeight: "600", color: OMAA_THEME.textPrimary },
  cancelReasonBtn: { marginTop: 12, alignItems: "center", paddingVertical: 10 },
  cancelReasonText: { color: OMAA_THEME.textSecondary, fontWeight: "700" },
  modalScreen: { flex: 1, backgroundColor: OMAA_THEME.brandBlue, padding: 24, justifyContent: "center", alignItems: "center" },
  bellBadge: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: OMAA_THEME.softGreenBg, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginBottom: 22 },
  bellTitle: { color: OMAA_THEME.softGreenDark, fontSize: 13, fontWeight: "900", letterSpacing: 0.8 },
  timerCircle: { width: 116, height: 116, borderRadius: 58, borderWidth: 5, borderColor: OMAA_THEME.softGreen, backgroundColor: "rgba(255,255,255,0.1)", justifyContent: "center", alignItems: "center", marginBottom: 24 },
  timerText: { color: OMAA_THEME.white, fontSize: 30, fontWeight: "900" },
  timerSub: { color: "#A7F3D0", fontSize: 10, fontWeight: "800" },
  modalCard: { width: "100%", backgroundColor: OMAA_THEME.white, borderRadius: 18, padding: 18, marginBottom: 24 },
  modalCategory: { color: OMAA_THEME.brandBlue, fontWeight: "800", fontSize: 13 },
  modalOrder: { color: OMAA_THEME.textPrimary, fontWeight: "900", fontSize: 18, marginTop: 4 },
  modalDetail: { color: OMAA_THEME.textSecondary, fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: "row", gap: 12, width: "100%" },
});
