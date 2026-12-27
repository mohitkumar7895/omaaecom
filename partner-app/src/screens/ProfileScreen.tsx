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
import { Ionicons } from "@expo/vector-icons";
import { apiRequest, setPartnerToken } from "../api/client";
import FormInput from "../components/FormInput";
import { OMAA_THEME } from "../theme";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type ProfileSection =
  | "menu"
  | "calendar"
  | "ratecard"
  | "history"
  | "warranties"
  | "notifications"
  | "qr";

export default function ProfileScreen({
  partner,
  initialSection = "menu",
  onLogout,
}: {
  partner: any;
  initialSection?: ProfileSection;
  onLogout: () => void;
}) {
  const [section, setSection] = useState<ProfileSection>(initialSection);

  const [avail, setAvail] = useState<any>(null);
  const [monthYm, setMonthYm] = useState<string>(new Date().toISOString().slice(0, 7));
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [holidayDate, setHolidayDate] = useState("");
  const [holidayReason, setHolidayReason] = useState("");

  const [rateCard, setRateCard] = useState<any>(null);
  const [rcSearch, setRcSearch] = useState("");
  const [historyJobs, setHistoryJobs] = useState<any[]>([]);
  const [warranties, setWarranties] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [reviewQr, setReviewQr] = useState<any>(null);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const loadAvail = (m = monthYm) =>
    apiRequest(`/partner/availability?month=${m}`).then(setAvail).catch(() => {});

  const shiftMonth = (delta: number) => {
    const [y, m] = monthYm.split("-").map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    setMonthYm(next);
    loadAvail(next);
  };

  const markMonthlyDate = async (
    dateStr: string,
    status: "AVAILABLE" | "UNAVAILABLE" | "NOT_MARKED",
    slots?: { morning_slot: boolean; afternoon_slot: boolean; evening_slot: boolean }
  ) => {
    const existing = (avail?.monthly_dates || []).find((x: any) => x.avail_date === dateStr);
    const payload = {
      avail_date: dateStr,
      status,
      morning_slot: slots?.morning_slot ?? existing?.morning_slot ?? true,
      afternoon_slot: slots?.afternoon_slot ?? existing?.afternoon_slot ?? true,
      evening_slot: slots?.evening_slot ?? existing?.evening_slot ?? true,
    };
    await apiRequest("/partner/availability", { method: "PATCH", body: { set_date: payload } });
    loadAvail(monthYm);
  };

  const submitMonthlyAvailability = async () => {
    await apiRequest("/partner/availability", { method: "PATCH", body: { submit_month: monthYm } });
    Alert.alert("Submitted", `Monthly availability for ${monthYm} submitted to OMAA Admin!`);
    loadAvail(monthYm);
  };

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
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: OMAA_THEME.canvas }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => setSection("menu")} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={18} color={OMAA_THEME.brandBlue} />
            <Text style={styles.backText}>Back to Profile Menu</Text>
          </TouchableOpacity>

          {section === "calendar" && (() => {
            const [yr, mo] = monthYm.split("-").map(Number);
            const daysInMonth = new Date(yr, mo, 0).getDate();
            const firstDow = new Date(yr, mo - 1, 1).getDay();
            const dateMap: Record<string, any> = {};
            for (const m of avail?.monthly_dates || []) dateMap[m.avail_date] = m;
            const selInfo = dateMap[selectedDate];

            return (
            <>
              <View style={styles.card}>
                <View style={styles.rowBetween}>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => shiftMonth(-1)}><Text style={styles.qtyTxt}>‹</Text></TouchableOpacity>
                  <Text style={styles.title}>Monthly Calendar ({monthYm})</Text>
                  <TouchableOpacity style={styles.qtyBtn} onPress={() => shiftMonth(1)}><Text style={styles.qtyTxt}>›</Text></TouchableOpacity>
                </View>
                <View style={{ flexDirection: "row", gap: 12, marginBottom: 10 }}>
                  <Text style={{ fontSize: 11, color: "#059669", fontWeight: "700" }}>● Green: Available</Text>
                  <Text style={{ fontSize: 11, color: "#DC2626", fontWeight: "700" }}>● Red: Unavailable</Text>
                  <Text style={{ fontSize: 11, color: "#64748B", fontWeight: "700" }}>● Grey: Not Marked</Text>
                </View>

                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {DAYS.map((d) => (
                    <View key={d} style={{ width: "14.28%", alignItems: "center", marginBottom: 4 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700", color: OMAA_THEME.textMuted }}>{d}</Text>
                    </View>
                  ))}
                  {Array.from({ length: firstDow }).map((_, i) => (
                    <View key={`e-${i}`} style={{ width: "14.28%", height: 38 }} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const ds = `${monthYm}-${String(dayNum).padStart(2, "0")}`;
                    const info = dateMap[ds];
                    const bg =
                      info?.status === "AVAILABLE"
                        ? "#10B981"
                        : info?.status === "UNAVAILABLE"
                        ? "#EF4444"
                        : "#E2E8F0";
                    const txtColor = info ? "#FFFFFF" : "#334155";
                    const isSel = selectedDate === ds;
                    return (
                      <TouchableOpacity
                        key={ds}
                        onPress={() => setSelectedDate(ds)}
                        style={{
                          width: "14.28%",
                          padding: 2,
                        }}
                      >
                        <View
                          style={{
                            height: 36,
                            borderRadius: 8,
                            backgroundColor: bg,
                            justifyContent: "center",
                            alignItems: "center",
                            borderWidth: isSel ? 2 : 0,
                            borderColor: OMAA_THEME.brandBlue,
                          }}
                        >
                          <Text style={{ color: txtColor, fontWeight: "700", fontSize: 12 }}>{dayNum}</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#E2E8F0" }}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: OMAA_THEME.textPrimary, marginBottom: 6 }}>
                    Selected Date: {selectedDate}
                  </Text>
                  <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
                    <TouchableOpacity
                      style={[styles.qtyBtn, { flex: 1, width: "auto", backgroundColor: "#10B981", borderColor: "#10B981" }]}
                      onPress={() => markMonthlyDate(selectedDate, "AVAILABLE")}
                    >
                      <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>Available</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.qtyBtn, { flex: 1, width: "auto", backgroundColor: "#EF4444", borderColor: "#EF4444" }]}
                      onPress={() => markMonthlyDate(selectedDate, "UNAVAILABLE")}
                    >
                      <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>Unavailable</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.qtyBtn, { flex: 1, width: "auto", backgroundColor: "#94A3B8", borderColor: "#94A3B8" }]}
                      onPress={() => markMonthlyDate(selectedDate, "NOT_MARKED")}
                    >
                      <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>Clear</Text>
                    </TouchableOpacity>
                  </View>

                  {selInfo?.status === "AVAILABLE" && (
                    <View style={styles.slotGroup}>
                      <Text style={styles.slotLbl}>Morning</Text>
                      <Switch
                        value={Boolean(selInfo.morning_slot)}
                        onValueChange={(v) =>
                          markMonthlyDate(selectedDate, "AVAILABLE", {
                            morning_slot: v,
                            afternoon_slot: Boolean(selInfo.afternoon_slot),
                            evening_slot: Boolean(selInfo.evening_slot),
                          })
                        }
                        trackColor={{ false: "#CBD5E1", true: OMAA_THEME.brandBlue }}
                      />
                      <Text style={styles.slotLbl}>Afternoon</Text>
                      <Switch
                        value={Boolean(selInfo.afternoon_slot)}
                        onValueChange={(v) =>
                          markMonthlyDate(selectedDate, "AVAILABLE", {
                            morning_slot: Boolean(selInfo.morning_slot),
                            afternoon_slot: v,
                            evening_slot: Boolean(selInfo.evening_slot),
                          })
                        }
                        trackColor={{ false: "#CBD5E1", true: OMAA_THEME.brandBlue }}
                      />
                      <Text style={styles.slotLbl}>Evening</Text>
                      <Switch
                        value={Boolean(selInfo.evening_slot)}
                        onValueChange={(v) =>
                          markMonthlyDate(selectedDate, "AVAILABLE", {
                            morning_slot: Boolean(selInfo.morning_slot),
                            afternoon_slot: Boolean(selInfo.afternoon_slot),
                            evening_slot: v,
                          })
                        }
                        trackColor={{ false: "#CBD5E1", true: OMAA_THEME.brandBlue }}
                      />
                    </View>
                  )}

                  <TouchableOpacity
                    style={{
                      marginTop: 10,
                      backgroundColor: OMAA_THEME.brandBlue,
                      paddingVertical: 11,
                      borderRadius: 10,
                      alignItems: "center",
                    }}
                    onPress={submitMonthlyAvailability}
                  >
                    <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>
                      {avail?.submitted_at ? "Re-Submit Monthly Availability" : "Submit Monthly Availability"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.title}>Maximum Daily Jobs Limit</Text>
                <View style={styles.rowBetween}>
                  <Text style={styles.subText}>Max jobs per day</Text>
                  <View style={styles.qtyWrap}>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => changeMaxJobs(-1)}><Text style={styles.qtyTxt}>-</Text></TouchableOpacity>
                    <Text style={styles.qtyVal}>{avail?.max_daily_jobs || 5}</Text>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => changeMaxJobs(1)}><Text style={styles.qtyTxt}>+</Text></TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.title}>Weekly Calendar & Slots</Text>
                {(avail?.weekly_schedule || []).map((d: any) => (
                  <View key={d.day_of_week} style={styles.dayBlock}>
                    <View style={styles.rowBetween}>
                      <Text style={{ fontWeight: "800", fontSize: 14, color: OMAA_THEME.textPrimary }}>{DAYS[d.day_of_week]}</Text>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <Text style={styles.slotLbl}>{d.is_available ? "Available" : "Off"}</Text>
                        <Switch
                          value={Boolean(d.is_available)}
                          onValueChange={(v) => toggleDayField(d.day_of_week, "is_available", v)}
                          trackColor={{ false: "#CBD5E1", true: OMAA_THEME.softGreen }}
                        />
                      </View>
                    </View>
                    {d.is_available && (
                      <View style={styles.slotGroup}>
                        <Text style={styles.slotLbl}>AM</Text>
                        <Switch value={Boolean(d.morning_slot)} onValueChange={(v) => toggleDayField(d.day_of_week, "morning_slot", v)} trackColor={{ false: "#CBD5E1", true: OMAA_THEME.brandBlue }} />
                        <Text style={styles.slotLbl}>PM</Text>
                        <Switch value={Boolean(d.afternoon_slot)} onValueChange={(v) => toggleDayField(d.day_of_week, "afternoon_slot", v)} trackColor={{ false: "#CBD5E1", true: OMAA_THEME.brandBlue }} />
                        <Text style={styles.slotLbl}>Eve</Text>
                        <Switch value={Boolean(d.evening_slot)} onValueChange={(v) => toggleDayField(d.day_of_week, "evening_slot", v)} trackColor={{ false: "#CBD5E1", true: OMAA_THEME.brandBlue }} />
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
                      <Text style={{ color: OMAA_THEME.rose, fontWeight: "800", fontSize: 12 }}>Remove</Text>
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
                      <Text style={{ fontSize: 12, color: OMAA_THEME.brandBlue, fontWeight: "700" }}>{String(b.booking_date).slice(0, 10)} • {b.time_slot}</Text>
                    </View>
                  ))
                )}
              </View>
            </>
            );
          })()}

          {section === "ratecard" && (
            <View style={styles.card}>
              <Text style={styles.title}>OMAA Central Rate Card (Read-Only)</Text>
              <FormInput label="Search Services & Spare Parts" placeholder="Search part or service..." value={rcSearch} onChangeText={setRcSearch} />
              {(rateCard?.spare_parts || [])
                .filter((rc: any) => !rcSearch.trim() || `${rc.name} ${rc.category_title}`.toLowerCase().includes(rcSearch.toLowerCase()))
                .map((rc: any) => (
                  <View key={`rc_${rc.rate_card_id}`} style={styles.listRow}>
                    <Text style={{ flex: 1, fontWeight: "700", fontSize: 12 }}>{rc.name} ({rc.category_title})</Text>
                    <Text style={{ fontWeight: "800", color: OMAA_THEME.brandBlue, fontSize: 12 }}>₹{rc.price} (+₹{rc.labour_charges})</Text>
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
                      <Text style={{ fontSize: 11, color: OMAA_THEME.textSecondary }}>{j.booking_date} • {j.customer_name}</Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: "800", color: OMAA_THEME.brandBlue }}>{j.job_status}</Text>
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
                      <Text style={{ fontSize: 11, color: OMAA_THEME.textSecondary }}>{w.item_description}</Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: OMAA_THEME.softGreenDark }}>{w.status}</Text>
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
                  <Text style={{ color: OMAA_THEME.brandBlue, fontWeight: "700", fontSize: 12 }}>Mark all read</Text>
                </TouchableOpacity>
              </View>
              {notifications.length === 0 ? (
                <Text style={styles.subText}>No notifications yet.</Text>
              ) : (
                notifications.map((n) => (
                  <View key={n.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "800", fontSize: 12, color: n.is_read ? OMAA_THEME.textSecondary : OMAA_THEME.textPrimary }}>{n.title}</Text>
                      <Text style={{ fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 2 }}>{n.body}</Text>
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
              ) : (
                <View style={styles.qrBox}>
                  <Ionicons name="qr-code" size={64} color={OMAA_THEME.brandBlue} />
                </View>
              )}
              <Text style={{ fontSize: 12, color: OMAA_THEME.brandBlue, marginTop: 10, textAlign: "center" }}>{reviewQr?.google_review_page_url}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  const group1: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }[] = [
    { label: "Availability Calendar & Holidays", icon: "calendar-outline", onPress: () => setSection("calendar") },
    { label: "Purane Jobs / Service History", icon: "briefcase-outline", onPress: () => setSection("history") },
    { label: "Central Rate Card (Read-Only)", icon: "pricetags-outline", onPress: () => setSection("ratecard") },
    { label: "Warranty History (45d / 90d)", icon: "shield-checkmark-outline", onPress: () => setSection("warranties") },
    { label: "Notification Center", icon: "notifications-outline", onPress: () => setSection("notifications") },
  ];

  const group2: { label: string; sub?: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }[] = [
    {
      label: "Financial & KYC Details",
      sub: `KYC: ${partner?.kyc_status || "PENDING"} • Bank & ID on file`,
      icon: "card-outline",
      onPress: () =>
        Alert.alert(
          "KYC & Bank Verification",
          `Partner Code: ${partner?.partner_code}\nKYC Status: ${partner?.kyc_status}\nArea: ${partner?.service_area || "N/A"}\n\nContact OMAA Super Admin to update bank or identity documents.`
        ),
    },
    { label: "OMAA Company Google Review QR", icon: "qr-code-outline", onPress: () => setSection("qr") },
    { label: "Help Center / Support", icon: "help-circle-outline", onPress: () => Alert.alert("OMAA Support", "Call OMAA Operations Desk for customer coordination or wallet support.") },
    { label: "Terms & Privacy Policy", icon: "document-text-outline", onPress: () => Alert.alert("OMAA Partner Terms", "Customer phone privacy, live camera selfie verification, Admin OTP check, and central rate card compliance are mandatory.") },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.profileHeader}>
        <View style={styles.profileTop}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={28} color={OMAA_THEME.brandBlue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{partner?.full_name}</Text>
            <Text style={styles.sub}>★ {Number(partner?.rating_avg || 5).toFixed(2)} • {partner?.partner_code}</Text>
          </View>
        </View>
        <View style={styles.kycPill}>
          <Ionicons name="checkmark-circle" size={14} color={OMAA_THEME.softGreenDark} />
          <Text style={styles.kycPillText}>KYC STATUS: {partner?.kyc_status}</Text>
        </View>
      </View>

      <View style={styles.card}>
        {group1.map((m, idx) => (
          <TouchableOpacity key={idx} style={[styles.menuRow, idx === group1.length - 1 && { borderBottomWidth: 0 }]} onPress={m.onPress}>
            <View style={styles.menuLeft}>
              <View style={styles.menuIconWrap}>
                <Ionicons name={m.icon} size={18} color={OMAA_THEME.brandBlue} />
              </View>
              <Text style={styles.menuText}>{m.label}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={OMAA_THEME.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        {group2.map((m, idx) => (
          <TouchableOpacity key={idx} style={[styles.menuRow, idx === group2.length - 1 && { borderBottomWidth: 0 }]} onPress={m.onPress}>
            <View style={styles.menuLeft}>
              <View style={styles.menuIconWrap}>
                <Ionicons name={m.icon} size={18} color={OMAA_THEME.brandBlue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.menuText}>{m.label}</Text>
                {m.sub ? <Text style={{ fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 2 }}>{m.sub}</Text> : null}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={OMAA_THEME.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={18} color={OMAA_THEME.rose} />
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  content: { padding: 16, paddingBottom: 40 },
  profileHeader: { backgroundColor: OMAA_THEME.brandBlue, borderRadius: 20, padding: 18, marginBottom: 16 },
  profileTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: OMAA_THEME.white, justifyContent: "center", alignItems: "center" },
  name: { color: OMAA_THEME.white, fontSize: 19, fontWeight: "800" },
  sub: { color: "#C7D2FE", fontSize: 12, marginTop: 3 },
  kycPill: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12, alignSelf: "flex-start", backgroundColor: OMAA_THEME.softGreenBg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  kycPillText: { color: OMAA_THEME.softGreenDark, fontWeight: "800", fontSize: 11 },
  card: { backgroundColor: OMAA_THEME.white, borderRadius: 16, padding: 15, borderWidth: 1, borderColor: OMAA_THEME.border, marginBottom: 14 },
  title: { fontSize: 15, fontWeight: "800", color: OMAA_THEME.brandBlue, marginBottom: 10 },
  subText: { fontSize: 12, color: OMAA_THEME.textSecondary },
  menuRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 13, borderBottomWidth: 1, borderColor: OMAA_THEME.surfaceMuted },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  menuIconWrap: { width: 34, height: 34, borderRadius: 10, backgroundColor: OMAA_THEME.softBlueBg, justifyContent: "center", alignItems: "center" },
  menuText: { fontSize: 13, fontWeight: "700", color: OMAA_THEME.textPrimary, flex: 1 },
  logoutBtn: { flexDirection: "row", gap: 8, justifyContent: "center", backgroundColor: OMAA_THEME.roseBg, borderColor: OMAA_THEME.roseBorder, borderWidth: 1, borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  logoutText: { color: OMAA_THEME.rose, fontWeight: "800", fontSize: 14 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 14 },
  backText: { color: OMAA_THEME.brandBlue, fontWeight: "800", fontSize: 14 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  dayBlock: { paddingVertical: 10, borderBottomWidth: 1, borderColor: OMAA_THEME.surfaceMuted },
  slotGroup: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 },
  slotLbl: { fontSize: 11, color: OMAA_THEME.textSecondary, fontWeight: "700" },
  listRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10, borderBottomWidth: 1, borderColor: OMAA_THEME.surfaceMuted },
  qtyWrap: { flexDirection: "row", alignItems: "center", gap: 10 },
  qtyBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: OMAA_THEME.brandBlue, justifyContent: "center", alignItems: "center" },
  qtyTxt: { color: OMAA_THEME.white, fontWeight: "900", fontSize: 16 },
  qtyVal: { fontSize: 15, fontWeight: "800", color: OMAA_THEME.textPrimary },
  primaryBtn: { backgroundColor: OMAA_THEME.brandBlue, borderRadius: 12, paddingVertical: 13, alignItems: "center", marginBottom: 8 },
  btnText: { color: OMAA_THEME.white, fontWeight: "800", fontSize: 13 },
  qrBox: { alignItems: "center", padding: 28, backgroundColor: OMAA_THEME.softBlueBg, borderRadius: 14, marginVertical: 12 },
});
