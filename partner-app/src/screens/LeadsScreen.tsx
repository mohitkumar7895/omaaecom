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
} from "react-native";
import { apiRequest } from "../api/client";

export default function LeadsScreen({ onLeadAccepted }: { onLeadAccepted: () => void }) {
  const [tab, setTab] = useState<"new" | "accepted" | "rejected">("new");
  const [leads, setLeads] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [incomingLead, setIncomingLead] = useState<any | null>(null);
  const [countdown, setCountdown] = useState(0);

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

  const handleReject = async (dispatchId: number) => {
    try {
      await apiRequest(`/partner/leads/${dispatchId}/reject`, {
        method: "POST",
        body: { reason: "Partner unavailable right now" },
      });
      setIncomingLead(null);
      load();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  return (
    <View style={styles.container}>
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
          <Text style={styles.empty}>No {tab} leads right now.</Text>
        ) : (
          leads.map((item) => (
            <View key={item.dispatch_id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.orderId}>Order #{item.booking.order_id}</Text>
                <Text style={styles.badge}>{item.booking.service_category}</Text>
              </View>
              <Text style={styles.customer}>{item.booking.customer_name}</Text>
              <Text style={styles.meta}>📍 {item.booking.address}</Text>
              <Text style={styles.meta}>🗓 {item.booking.booking_date} • {item.booking.time_slot}</Text>
              {item.booking.customer_problem ? (
                <Text style={styles.meta}>🔧 Problem: {item.booking.customer_problem}</Text>
              ) : null}
              {item.booking.admin_instructions ? (
                <Text style={styles.adminNote}>Admin Note: {item.booking.admin_instructions}</Text>
              ) : null}
              <Text style={styles.privacyTag}>Customer contact handled exclusively by OMAA Admin</Text>

              {tab === "new" && item.seconds_remaining > 0 && (
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.rejectBtn} onPress={() => handleReject(item.dispatch_id)}>
                    <Text style={styles.btnText}>Reject</Text>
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

      {/* Full-Screen Urban Company Style Incoming Lead Bell Modal */}
      <Modal visible={Boolean(incomingLead)} animationType="slide" transparent={false}>
        <View style={styles.modalScreen}>
          <Text style={styles.bellTitle}>🔔 INCOMING SERVICE LEAD</Text>
          <View style={styles.timerCircle}>
            <Text style={styles.timerText}>{countdown}s</Text>
          </View>
          {incomingLead && (
            <View style={styles.modalCard}>
              <Text style={styles.modalCategory}>{incomingLead.booking.service_category}</Text>
              <Text style={styles.modalOrder}>Booking #{incomingLead.booking.order_id} • {incomingLead.booking.customer_name}</Text>
              <Text style={styles.modalDetail}>📍 {incomingLead.booking.address}</Text>
              <Text style={styles.modalDetail}>🕒 {incomingLead.booking.booking_date} • {incomingLead.booking.time_slot}</Text>
              {incomingLead.booking.customer_problem ? (
                <Text style={styles.modalDetail}>🔧 {incomingLead.booking.customer_problem}</Text>
              ) : null}
            </View>
          )}
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.rejectBtn, { paddingVertical: 16 }]}
              onPress={() => incomingLead && handleReject(incomingLead.dispatch_id)}
            >
              <Text style={[styles.btnText, { fontSize: 16 }]}>REJECT LEAD</Text>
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
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  tabs: { flexDirection: "row", padding: 12, gap: 8, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: "center", backgroundColor: "#F1F5F9" },
  tabBtnActive: { backgroundColor: "#0F172A" },
  tabText: { fontSize: 12, fontWeight: "700", color: "#475569" },
  tabTextActive: { color: "#FFFFFF" },
  list: { padding: 14, paddingBottom: 32 },
  empty: { textAlign: "center", color: "#64748B", marginTop: 40, fontSize: 14 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontWeight: "800", fontSize: 14, color: "#0F172A" },
  badge: { backgroundColor: "#EEF2FF", color: "#4338CA", fontWeight: "700", fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  customer: { fontSize: 15, fontWeight: "700", color: "#1E293B", marginTop: 6 },
  meta: { fontSize: 12, color: "#475569", marginTop: 4 },
  adminNote: { fontSize: 12, color: "#B45309", backgroundColor: "#FEF3C7", padding: 6, borderRadius: 6, marginTop: 6 },
  privacyTag: { fontSize: 11, color: "#64748B", fontStyle: "italic", marginTop: 8 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  acceptBtn: { flex: 1, backgroundColor: "#059669", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  rejectBtn: { flex: 1, backgroundColor: "#E11D48", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  btnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  modalScreen: { flex: 1, backgroundColor: "#0F172A", padding: 24, justifyContent: "center", alignItems: "center" },
  bellTitle: { color: "#FACC15", fontSize: 20, fontWeight: "900", letterSpacing: 1, marginBottom: 20 },
  timerCircle: { width: 110, height: 110, borderRadius: 55, borderWidth: 5, borderColor: "#10B981", justifyContent: "center", alignItems: "center", marginBottom: 24 },
  timerText: { color: "#FFFFFF", fontSize: 30, fontWeight: "900" },
  modalCard: { width: "100%", backgroundColor: "#1E293B", borderRadius: 16, padding: 18, marginBottom: 24 },
  modalCategory: { color: "#818CF8", fontWeight: "800", fontSize: 14 },
  modalOrder: { color: "#FFFFFF", fontWeight: "800", fontSize: 18, marginTop: 4 },
  modalDetail: { color: "#CBD5E1", fontSize: 13, marginTop: 8 },
  modalActions: { flexDirection: "row", gap: 12, width: "100%" },
});
