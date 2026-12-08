import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Switch,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { apiRequest, setPartnerToken } from "../api/client";
import FormInput from "../components/FormInput";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ProfileScreen({ partner, onLogout }: { partner: any; onLogout: () => void }) {
  const [section, setSection] = useState<
    "menu" | "calendar" | "ratecard" | "history" | "warranties" | "notifications" | "qr"
  >("menu");

  const [avail, setAvail] = useState<any>(null);
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayReason, setHolidayReason] = useState("");

  const [rateCard, setRateCard] = useState<any>(null);
  const [rcSearch, setRcSearch] = useState("");
  const [historyJobs, setHistoryJobs] = useState<any[]>([]);
  const [warranties, setWarranties] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [reviewQr, setReviewQr] = useState<any>(null);

  const loadAvail = () => apiRequest("/partner/availability").then(setAvail).catch(() => {});

  useEffect(() => {
    if (section === "calendar") loadAvail();
    if (section === "ratecard") apiRequest("/partner/rate-card").then(setRateCard).catch(() => {});
    if (section === "history") apiRequest("/partner/jobs?tab=my").then((r) => setHistoryJobs(r.jobs || [])).catch(() => {});
    if (section === "warranties") apiRequest("/partner/warranties").then((r) => setWarranties(r.warranties || [])).catch(() => {});
    if (section === "notifications") apiRequest("/partner/notifications").then((r) => setNotifications(r.notifications || [])).catch(() => {});
    if (section === "qr") apiRequest("/partner/review-qr").then(setReviewQr).catch(() => {});
  }, [section]);

  const toggleDayField = async (
    dayOfWeek: number,
    field: "is_available" | "morning_slot" | "afternoon_slot" | "evening_slot",
    val: boolean
  ) => {
    const updated = (avail?.weekly_schedule || []).map((d: any) =>
      d.day_of_week === dayOfWeek ? { ...d, [field]: val } : d
    );
    setAvail({ ...avail, weekly_schedule: updated });
    await apiRequest("/partner/availability", { method: "PATCH", body: { weekly_schedule: updated } });
  };

  const changeMaxJobs = async (delta: number) => {
    const next = Math.min(30, Math.max(1, Number(avail?.max_daily_jobs || 5) + delta));
    setAvail({ ...avail, max_daily_jobs: next });
    await apiRequest("/partner/availability", { method: "PATCH", body: { max_daily_jobs: next } });
  };

  const handleAddHoliday = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(holidayDate.trim())) {
      Alert.alert("Date Format", "Enter holiday date as YYYY-MM-DD (e.g. 2026-12-25).");
      return;
    }
    await apiRequest("/partner/availability", {
      method: "PATCH",
      body: { add_holiday: { holiday_date: holidayDate.trim(), reason: holidayReason.trim() || "Personal Leave" } },
    });
    setHolidayDate("");
    setHolidayReason("");
    loadAvail();
  };

  const handleDeleteHoliday = async (id: number) => {
    await apiRequest("/partner/availability", { method: "PATCH", body: { remove_holiday_id: id } });
    loadAvail();
  };

  const markAllNotificationsRead = async () => {
    await apiRequest("/partner/notifications", { method: "PATCH", body: { mark_all: true } });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleLogout = async () => {
    await setPartnerToken(null);
    onLogout();
  };

  if (section !== "menu") {
    return (
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#F8FAFC" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => setSection("menu")} style={{ marginBottom: 14 }}>
            <Text style={{ color: "#4F46E5", fontWeight: "800", fontSize: 14 }}>← Back to Profile Menu</Text>
          </TouchableOpacity>

          {section === "calendar" && (
            <>
              <View style={styles.card}>
                <Text style={styles.title}>Maximum Daily Jobs Limit</Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.subText}>Max jobs you can accept per day</Text>
                  <View style={styles.qtyWrap}>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => changeMaxJobs(-1)}><Text style={styles.qtyTxt}>-</Text></TouchableOpacity>
                    <Text style={styles.qtyVal}>{avail?.max_daily_jobs || 5}</Text>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => changeMaxJobs(1)}><Text style={styles.qtyTxt}>+</Text></TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.title}>Weekly Calendar & Time Slots</Text>
                {(avail?.weekly_schedule || []).map((d: any) => (
                  <View key={d.day_of_week} style={styles.dayBlock}>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontWeight: "800", fontSize: 14, color: "#0F172A" }}>{DAYS[d.day_of_week]}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Text style={styles.slotLbl}>{d.is_available ? "Available" : "Off"}</Text>
                        <Switch value={Boolean(d.is_available)} onValueChange={(v) => toggleDayField(d.day_of_week, "is_available", v)} />
                      </View>
                    </View>
                    {d.is_available && (
                      <View style={styles.slotGroup}>
                        <Text style={styles.slotLbl}>Morning</Text>
                        <Switch value={Boolean(d.morning_slot)} onValueChange={(v) => toggleDayField(d.day_of_week, "morning_slot", v)} />
                        <Text style={styles.slotLbl}>Afternoon</Text>
                        <Switch value={Boolean(d.afternoon_slot)} onValueChange={(v) => toggleDayField(d.day_of_week, "afternoon_slot", v)} />
                        <Text style={styles.slotLbl}>Evening</Text>
                        <Switch value={Boolean(d.evening_slot)} onValueChange={(v) => toggleDayField(d.day_of_week, "evening_slot", v)} />
                      </View>
                    )}
                  </View>
                ))}
              </View>

              <View style={styles.card}>
                <Text style={styles.title}>Mark Holiday / Leave</Text>
                <FormInput label="Holiday Date (YYYY-MM-DD)" placeholder="e.g. 2026-12-25" value={holidayDate} onChangeText={setHolidayDate} />
                <FormInput label="Reason" placeholder="e.g. Family function" value={holidayReason} onChangeText={setHolidayReason} />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleAddHoliday}>
                  <Text style={styles.btnText}>Add Holiday</Text>
                </TouchableOpacity>
                {(avail?.holidays || []).map((h: any) => (
                  <View key={h.id} style={styles.listRow}>
                    <Text style={{ fontWeight: "700", fontSize: 12 }}>{String(h.holiday_date).slice(0, 10)} • {h.reason}</Text>
                    <TouchableOpacity onPress={() => handleDeleteHoliday(h.id)}>
                      <Text style={{ color: "#E11D48", fontWeight: "800", fontSize: 12 }}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <View style={styles.card}>
                <Text style={styles.title}>Already Booked Slots</Text>
                {(avail?.already_booked_slots || []).length === 0 ? (
                  <Text style={styles.subText}>No upcoming booked slots.</Text>
                ) : (
                  (avail?.already_booked_slots || []).map((b: any) => (
                    <View key={b.booking_id} style={styles.listRow}>
                      <Text style={{ fontWeight: "700", fontSize: 12 }}>#{b.order_id} • {b.category}</Text>
                      <Text style={{ fontSize: 12, color: "#4F46E5", fontWeight: "700" }}>{String(b.booking_date).slice(0, 10)} • {b.time_slot}</Text>
                    </View>
                  ))
                )}
              </View>
            </>
          )}

          {section === "ratecard" && (
            <View style={styles.card}>
              <Text style={styles.title}>OMAA Central Rate Card (Read-Only)</Text>
              <FormInput label="Search Services & Spare Parts" placeholder="Search part or service..." value={rcSearch} onChangeText={setRcSearch} />
              {(rateCard?.spare_parts || [])
                .filter((rc: any) => !rcSearch.trim() || `${rc.name} ${rc.category_title}`.toLowerCase().includes(rcSearch.toLowerCase()))
                .map((rc: any) => (
                  <View key={`rc_${rc.rate_card_id}`} style={styles.listRow}>
                    <Text style={{ flex: 1, fontWeight: "700", fontSize: 12 }}>{rc.name} ({rc.category_title})</Text>
                    <Text style={{ fontWeight: "800", color: "#4F46E5", fontSize: 12 }}>₹{rc.price} (+₹{rc.labour_charges})</Text>
                  </View>
                ))}
            </View>
          )}

          {section === "history" && (
            <View style={styles.card}>
              <Text style={styles.title}>Service & Booking History</Text>
              {historyJobs.length === 0 ? (
                <Text style={styles.subText}>No booking history yet.</Text>
              ) : (
                historyJobs.map((j) => (
                  <View key={j.booking_id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "800", fontSize: 12 }}>#{j.order_id} • {j.service_category}</Text>
                      <Text style={{ fontSize: 11, color: "#475569" }}>{j.booking_date} • {j.customer_name}</Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: "800", color: "#4F46E5" }}>{j.job_status}</Text>
                  </View>
                ))
              )}
            </View>
          )}

          {section === "warranties" && (
            <View style={styles.card}>
              <Text style={styles.title}>Warranty History (45d Service / 90d Parts)</Text>
              {warranties.length === 0 ? (
                <Text style={styles.subText}>No warranty records yet.</Text>
              ) : (
                warranties.map((w) => (
                  <View key={w.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "800", fontSize: 12 }}>#{w.order_id} • {w.warranty_type} ({w.days_valid}d)</Text>
                      <Text style={{ fontSize: 11, color: "#475569" }}>{w.item_description}</Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: "#059669" }}>{w.status}</Text>
                  </View>
                ))
              )}
            </View>
          )}

          {section === "notifications" && (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>Notification Center</Text>
                <TouchableOpacity onPress={markAllNotificationsRead}>
                  <Text style={{ color: "#4F46E5", fontWeight: "700", fontSize: 12 }}>Mark all read</Text>
                </TouchableOpacity>
              </View>
              {notifications.length === 0 ? (
                <Text style={styles.subText}>No notifications yet.</Text>
              ) : (
                notifications.map((n) => (
                  <View key={n.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "800", fontSize: 12, color: n.is_read ? "#475569" : "#0F172A" }}>{n.title}</Text>
                      <Text style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{n.body}</Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {section === "qr" && (
            <View style={styles.card}>
              <Text style={styles.title}>OMAA Company Official Google Review QR</Text>
              <Text style={styles.subText}>{reviewQr?.note}</Text>
              {reviewQr?.google_review_qr_url ? (
                <Image source={{ uri: reviewQr.google_review_qr_url }} style={{ width: 220, height: 220, alignSelf: "center", marginVertical: 14 }} />
              ) : null}
              <Text style={{ fontSize: 12, color: "#4F46E5", marginTop: 10 }}>{reviewQr?.google_review_page_url}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  const menuItems: { label: string; onPress: () => void }[] = [
    { label: "📅 Availability Calendar, Slots & Holidays", onPress: () => setSection("calendar") },
    { label: "📋 Central Rate Card (Read-Only)", onPress: () => setSection("ratecard") },
    { label: "🗂 Service & Booking History", onPress: () => setSection("history") },
    { label: "🛡 Warranty History (45d / 90d)", onPress: () => setSection("warranties") },
    { label: "🔔 Notification Center", onPress: () => setSection("notifications") },
    { label: "⭐ OMAA Company Google Review QR", onPress: () => setSection("qr") },
    { label: "📞 Help & Support (OMAA Operations)", onPress: () => Alert.alert("OMAA Support", "Contact Super Admin Operations Desk for customer coordination or wallet support.") },
    { label: "📄 Terms & Conditions", onPress: () => Alert.alert("OMAA Partner Terms", "Customer phone privacy, live camera selfie verification, Admin OTP check, and central rate card compliance are mandatory.") },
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
            <Text style={{ color: "#94A3B8", fontWeight: "800", fontSize: 16 }}>›</Text>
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
  profileHeader: { backgroundColor: "#0F172A", borderRadius: 18, padding: 18, marginBottom: 16 },
  name: { color: "#FFFFFF", fontSize: 20, fontWeight: "800" },
  sub: { color: "#94A3B8", fontSize: 12, marginTop: 4 },
  kycPill: { marginTop: 8, alignSelf: "flex-start", backgroundColor: "#10B981", color: "#FFFFFF", fontWeight: "800", fontSize: 11, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 15, borderWidth: 1, borderColor: "#E2E8F0", marginBottom: 14 },
  title: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 10 },
  subText: { fontSize: 12, color: "#64748B" },
  menuRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderColor: "#F1F5F9" },
  menuText: { fontSize: 13, fontWeight: "700", color: "#1E293B" },
  logoutBtn: { backgroundColor: "#FEE2E2", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  logoutText: { color: "#B91C1C", fontWeight: "800", fontSize: 14 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dayBlock: { paddingVertical: 10, borderBottomWidth: 1, borderColor: "#F1F5F9" },
  slotGroup: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  slotLbl: { fontSize: 11, color: "#475569", fontWeight: "700" },
  listRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderColor: "#F1F5F9" },
  qtyWrap: { flexDirection: "row", alignItems: "center", gap: 10 },
  qtyBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: "#0F172A", justifyContent: "center", alignItems: "center" },
  qtyTxt: { color: "#FFFFFF", fontWeight: "900", fontSize: 16 },
  qtyVal: { fontSize: 15, fontWeight: "800", color: "#0F172A" },
  primaryBtn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 13, alignItems: "center", marginBottom: 8 },
  btnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
});
