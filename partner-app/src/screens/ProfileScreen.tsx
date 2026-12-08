import React, { useEffect, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Switch, Alert } from "react-native";
import { apiRequest, setPartnerToken } from "../api/client";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ProfileScreen({ partner, onLogout }: { partner: any; onLogout: () => void }) {
  const [section, setSection] = useState<"menu" | "calendar" | "ratecard" | "warranties" | "notifications" | "qr">("menu");
  const [avail, setAvail] = useState<any>(null);
  const [rateCard, setRateCard] = useState<any>(null);
  const [warranties, setWarranties] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [reviewQr, setReviewQr] = useState<any>(null);

  useEffect(() => {
    if (section === "calendar") apiRequest("/partner/availability").then(setAvail).catch(() => {});
    if (section === "ratecard") apiRequest("/partner/rate-card").then(setRateCard).catch(() => {});
    if (section === "warranties") apiRequest("/partner/warranties").then((r) => setWarranties(r.warranties || [])).catch(() => {});
    if (section === "notifications") apiRequest("/partner/notifications").then((r) => setNotifications(r.notifications || [])).catch(() => {});
    if (section === "qr") apiRequest("/partner/review-qr").then(setReviewQr).catch(() => {});
  }, [section]);

  const toggleDaySlot = async (dayOfWeek: number, field: "morning_slot" | "afternoon_slot" | "evening_slot", val: boolean) => {
    const updated = (avail?.weekly_schedule || []).map((d: any) =>
      d.day_of_week === dayOfWeek ? { ...d, [field]: val } : d
    );
    setAvail({ ...avail, weekly_schedule: updated });
    await apiRequest("/partner/availability", { method: "PATCH", body: { weekly_schedule: updated } });
  };

  const handleLogout = async () => {
    await setPartnerToken(null);
    onLogout();
  };

  if (section !== "menu") {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <TouchableOpacity onPress={() => setSection("menu")} style={{ marginBottom: 14 }}>
          <Text style={{ color: "#4F46E5", fontWeight: "800" }}>← Back to Profile Menu</Text>
        </TouchableOpacity>

        {section === "calendar" && (
          <View style={styles.card}>
            <Text style={styles.title}>Availability Calendar (Max {avail?.max_daily_jobs || 5} Jobs/Day)</Text>
            {(avail?.weekly_schedule || []).map((d: any) => (
              <View key={d.day_of_week} style={styles.dayRow}>
                <Text style={{ fontWeight: "800", width: 42 }}>{DAYS[d.day_of_week]}</Text>
                <View style={styles.slotGroup}>
                  <Text style={styles.slotLbl}>AM</Text>
                  <Switch value={Boolean(d.morning_slot)} onValueChange={(v) => toggleDaySlot(d.day_of_week, "morning_slot", v)} />
                  <Text style={styles.slotLbl}>PM</Text>
                  <Switch value={Boolean(d.afternoon_slot)} onValueChange={(v) => toggleDaySlot(d.day_of_week, "afternoon_slot", v)} />
                  <Text style={styles.slotLbl}>Eve</Text>
                  <Switch value={Boolean(d.evening_slot)} onValueChange={(v) => toggleDaySlot(d.day_of_week, "evening_slot", v)} />
                </View>
              </View>
            ))}
          </View>
        )}

        {section === "ratecard" && (
          <View style={styles.card}>
            <Text style={styles.title}>OMAA Central Rate Card (Read-Only)</Text>
            {(rateCard?.spare_parts || []).map((rc: any) => (
              <View key={rc.rate_card_id} style={styles.listRow}>
                <Text style={{ flex: 1, fontWeight: "700", fontSize: 12 }}>{rc.name} ({rc.category_title})</Text>
                <Text style={{ fontWeight: "800", color: "#4F46E5", fontSize: 12 }}>₹{rc.price} (+₹{rc.labour_charges})</Text>
              </View>
            ))}
          </View>
        )}

        {section === "warranties" && (
          <View style={styles.card}>
            <Text style={styles.title}>Service & Spare Parts Warranty History</Text>
            {warranties.map((w) => (
              <View key={w.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "800", fontSize: 12 }}>#{w.order_id} • {w.warranty_type} ({w.days_valid}d)</Text>
                  <Text style={{ fontSize: 11, color: "#475569" }}>{w.item_description}</Text>
                </View>
                <Text style={{ fontSize: 11, fontWeight: "700", color: "#059669" }}>{w.status}</Text>
              </View>
            ))}
          </View>
        )}

        {section === "notifications" && (
          <View style={styles.card}>
            <Text style={styles.title}>Notification Center</Text>
            {notifications.map((n) => (
              <View key={n.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "800", fontSize: 12 }}>{n.title}</Text>
                  <Text style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>{n.body}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {section === "qr" && (
          <View style={styles.card}>
            <Text style={styles.title}>OMAA Company Official Google Review QR</Text>
            <Text style={{ fontSize: 12, color: "#475569", marginTop: 6 }}>{reviewQr?.note}</Text>
            <Text style={{ fontSize: 12, color: "#4F46E5", marginTop: 10 }}>{reviewQr?.google_review_page_url}</Text>
          </View>
        )}
      </ScrollView>
    );
  }

  const menuItems: { label: string; onPress: () => void }[] = [
    { label: "Availability Calendar & Weekly Slots", onPress: () => setSection("calendar") },
    { label: "Central Rate Card (Read-Only)", onPress: () => setSection("ratecard") },
    { label: "Warranty History (45d Service / 90d Parts)", onPress: () => setSection("warranties") },
    { label: "Notification Center", onPress: () => setSection("notifications") },
    { label: "OMAA Company Google Review QR", onPress: () => setSection("qr") },
    { label: "Help & Support (Contact Super Admin)", onPress: () => Alert.alert("OMAA Support", "Call OMAA Operations Desk for customer communication or job assistance.") },
    { label: "Terms & Conditions", onPress: () => Alert.alert("OMAA Partner Terms", "Customer phone privacy, live selfie verification, and central rate card compliance are mandatory.") },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileHeader}>
        <Text style={styles.name}>{partner?.full_name}</Text>
        <Text style={styles.sub}>{partner?.partner_code} • {partner?.mobile}</Text>
        <Text style={styles.kycPill}>KYC: {partner?.kyc_status}</Text>
      </View>

      <View style={styles.card}>
        {menuItems.map((m, idx) => (
          <TouchableOpacity key={idx} style={styles.menuRow} onPress={m.onPress}>
            <Text style={styles.menuText}>{m.label}</Text>
            <Text style={{ color: "#94A3B8", fontWeight: "800" }}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  content: { padding: 16, paddingBottom: 40 },
  profileHeader: { backgroundColor: "#0F172A", borderRadius: 16, padding: 18, marginBottom: 16 },
  name: { color: "#FFFFFF", fontSize: 20, fontWeight: "800" },
  sub: { color: "#94A3B8", fontSize: 12, marginTop: 4 },
  kycPill: { marginTop: 8, alignSelf: "flex-start", backgroundColor: "#10B981", color: "#FFFFFF", fontWeight: "800", fontSize: 11, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, borderWidth: 1, borderColor: "#E2E8F0", marginBottom: 14 },
  title: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 10 },
  menuRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderColor: "#F1F5F9" },
  menuText: { fontSize: 13, fontWeight: "700", color: "#1E293B" },
  logoutBtn: { backgroundColor: "#FEE2E2", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  logoutText: { color: "#B91C1C", fontWeight: "800", fontSize: 14 },
  dayRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8, borderBottomWidth: 1, borderColor: "#F1F5F9" },
  slotGroup: { flexDirection: "row", alignItems: "center", gap: 4 },
  slotLbl: { fontSize: 11, color: "#475569", fontWeight: "700" },
  listRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderColor: "#F1F5F9" },
});
