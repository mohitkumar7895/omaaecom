import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Image,
  Alert,
  RefreshControl,
  Linking,
  Platform,
  StatusBar as RNStatusBar,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { adminRequest, getAdminToken, setAdminCache, setAdminToken } from "../api/adminClient";

const OC = {
  bg: "#f4f6fb",
  card: "#ffffff",
  ink: "#1e293b",
  muted: "#64748b",
  line: "#e2e8f0",
  brand: "#33399f",
  tint: "#eef0ff",
  green: "#10b981",
  greenDark: "#059669",
  red: "#ef4444",
  white: "#ffffff",
};

const DEFAULT_EMAIL = "admin@omaacompany.com";
const DEFAULT_PASS = "OmaaAdmin@2026";

type TabName =
  | "Dashboard"
  | "Bookings"
  | "Invoices"
  | "History"
  | "Partners"
  | "Available partners"
  | "Availability"
  | "Wallet"
  | "Alerts"
  | "Settings";

const TABS: { name: TabName; icon: keyof typeof Ionicons.glyphMap }[] = [
  { name: "Dashboard", icon: "grid-outline" },
  { name: "Bookings", icon: "calendar-outline" },
  { name: "Invoices", icon: "receipt-outline" },
  { name: "History", icon: "time-outline" },
  { name: "Partners", icon: "people-outline" },
  { name: "Available partners", icon: "checkmark-circle-outline" },
  { name: "Availability", icon: "calendar-number-outline" },
  { name: "Wallet", icon: "wallet-outline" },
  { name: "Alerts", icon: "notifications-outline" },
  { name: "Settings", icon: "settings-outline" },
];

export default function AdminPanelScreen({ onExitAdmin }: { onExitAdmin: () => void }) {
  const [syncing, setSyncing] = useState(true);
  const [tab, setTab] = useState<TabName>("Dashboard");
  const [refreshing, setRefreshing] = useState(false);

  const [overview, setOverview] = useState<any>(null);
  const [partners, setPartners] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [estimates, setEstimates] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [availPartners, setAvailPartners] = useState<any[]>([]);
  const [availMonth, setAvailMonth] = useState(new Date().toISOString().slice(0, 7));

  const [historyFilter, setHistoryFilter] = useState<"Accepted" | "Completed" | "Cancelled">("Accepted");
  const [partnerFilter, setPartnerFilter] = useState<"All" | "Approved" | "Pending">("All");

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bf, setBf] = useState({
    customer_name: "",
    mobile: "",
    address: "",
    category_id: "",
    hub_area: "",
    customer_problem: "",
    time_slot: "Afternoon (12:00 PM - 4:00 PM)",
  });

  const [showPartnerForm, setShowPartnerForm] = useState(false);
  const [pf, setPf] = useState({
    full_name: "",
    mobile: "",
    password: "",
    service_area: "",
    doc_type: "AADHAAR",
    doc_number: "",
  });

  const [gst, setGst] = useState({ on: false, rate: "18", gstin: "" });

  const loadAll = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const [ov, pt, bk, es, py, st, av] = await Promise.all([
        adminRequest("/admin/partner-ops/overview"),
        adminRequest("/admin/partner-ops/partners"),
        adminRequest("/admin/partner-ops/bookings"),
        adminRequest("/admin/partner-ops/estimates"),
        adminRequest("/admin/partner-ops/payments"),
        adminRequest("/admin/partner-ops/settings"),
        adminRequest(`/admin/partner-ops/availability?month=${availMonth}`).catch(() => null),
      ]);
      if (ov?.success) setOverview(ov);
      if (pt?.success) setPartners(pt.partners || []);
      if (bk?.success) setBookings(bk.bookings || []);
      if (es?.success) setEstimates(es.estimates || []);
      if (py?.success) setPayments(py.payments || []);
      if (st?.success) setSettings(st.settings);
      if (av?.success) setAvailPartners(av.partners || []);
    } catch {
      // Silent retryable state
    } finally {
      setRefreshing(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        let tok = await getAdminToken();
        if (!tok) {
          const res = await adminRequest("/admin/partner-ops/auth", {
            method: "POST",
            auth: false,
            body: { email: DEFAULT_EMAIL, password: DEFAULT_PASS },
          });
          if (res?.token) {
            await setAdminToken(res.token);
            await setAdminCache(res.admin);
            tok = res.token;
          }
        }
        if (tok) {
          await loadAll(true);
        }
      } catch {
        setSyncing(false);
      }
    })();
  }, []);

  const s = overview?.summary || {};
  const logs: any[] = overview?.recent_logs || [];

  const handleCreateBooking = async () => {
    if (!bf.customer_name || !bf.address) {
      return Alert.alert("Required", "Customer name and address are required.");
    }
    try {
      const res = await adminRequest("/admin/partner-ops/bookings", {
        method: "POST",
        body: { ...bf, auto_dispatch: true },
      });
      Alert.alert("Success", `Booking #${res.order_id} created & dispatched!`);
      setShowBookingForm(false);
      setBf({
        customer_name: "",
        mobile: "",
        address: "",
        category_id: "",
        hub_area: "",
        customer_problem: "",
        time_slot: "Afternoon (12:00 PM - 4:00 PM)",
      });
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleCreatePartner = async () => {
    if (!pf.full_name || !pf.mobile || !pf.password || !pf.service_area) {
      return Alert.alert("Required", "Name, mobile, password, and location/hub are required.");
    }
    try {
      const res = await adminRequest("/admin/partner-ops/partners", {
        method: "POST",
        body: { ...pf, auto_approve: true },
      });
      Alert.alert("Partner Created", res.message || "Partner created & approved!");
      setShowPartnerForm(false);
      setPf({
        full_name: "",
        mobile: "",
        password: "",
        service_area: "",
        doc_type: "AADHAAR",
        doc_number: "",
      });
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleKyc = async (partner_id: number, kyc_status: string) => {
    try {
      const res = await adminRequest("/admin/partner-ops/partners", {
        method: "PATCH",
        body: { action: "KYC_DECISION", partner_id, kyc_status },
      });
      Alert.alert("Updated", res.message || `KYC ${kyc_status}`);
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleWallet = async (partner_id: number, txn_type: string, amount: number) => {
    try {
      await adminRequest("/admin/partner-ops/partners", {
        method: "PATCH",
        body: { action: "WALLET_ADJUST", partner_id, txn_type, amount, description: `Admin ${txn_type}` },
      });
      Alert.alert("Wallet Updated", `₹${amount} ${txn_type} applied.`);
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleGenerateOtp = async (booking_id: number) => {
    try {
      const res = await adminRequest("/admin/partner-ops/bookings", {
        method: "PATCH",
        body: { action: "GENERATE_JOB_OTP", booking_id },
      });
      Alert.alert("Job OTP Generated", `OTP: ${res.otp}\nShare this with the partner.`);
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleEstimate = async (estimate_id: number, decision: "APPROVED" | "REJECTED") => {
    try {
      await adminRequest("/admin/partner-ops/estimates", {
        method: "POST",
        body: { estimate_id, decision, customer_approval_note: "Approved via OC Admin" },
      });
      Alert.alert("Done", `Estimate ${decision}`);
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handlePayment = async (payment_id: number, status: "VERIFIED" | "DISPUTED") => {
    try {
      await adminRequest("/admin/partner-ops/payments", {
        method: "PATCH",
        body: { payment_id, status },
      });
      Alert.alert("Payment Updated", `Marked ${status}`);
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    try {
      await adminRequest("/admin/partner-ops/settings", {
        method: "PUT",
        body: settings,
      });
      Alert.alert("Saved", "Settings saved!");
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const completedBookings = bookings.filter((b) =>
    ["WORK_COMPLETED", "PAYMENT_RECORDED", "CLOSED", "Completed"].includes(b.job_status || b.working_status)
  );
  const availablePartnersList = partners.filter((p) => p.kyc_status === "APPROVED" && p.is_active && p.is_available);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor={OC.brand} />

      <View style={styles.header}>
        <Image source={require("../../assets/logoomaa.webp")} style={styles.headerLogo} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>OC Partner Admin</Text>
          <Text style={styles.headerSub}>{syncing ? "Syncing..." : "Super Admin • Live"}</Text>
        </View>
        <TouchableOpacity style={styles.headerBtn} onPress={() => loadAll()}>
          <Ionicons name="refresh" size={14} color={OC.brand} />
          <Text style={styles.headerBtnText}>Sync</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={async () => {
            await setAdminToken(null);
            onExitAdmin();
          }}
        >
          <Ionicons name="arrow-back" size={14} color={OC.brand} />
          <Text style={styles.headerBtnText}>Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.navWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 6 }}>
          {TABS.map((t) => {
            const active = tab === t.name;
            return (
              <TouchableOpacity
                key={t.name}
                onPress={() => setTab(t.name)}
                style={[styles.navTab, active && styles.navTabActive]}
              >
                <Ionicons name={t.icon} size={15} color={active ? OC.brand : OC.muted} />
                <Text style={[styles.navTabText, active && styles.navTabTextActive]}>{t.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.main}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadAll()} />}
      >
        {tab === "Dashboard" && (
          <View>
            <View style={styles.row}>
              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={() => {
                  setTab("Bookings");
                  setShowBookingForm(true);
                }}
              >
                <Ionicons name="add-circle-outline" size={16} color="#fff" />
                <Text style={styles.btnPrimaryText}>New booking</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnOutline} onPress={() => setTab("Partners")}>
                <Text style={styles.btnOutlineText}>Partners</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btnOutline} onPress={() => setTab("Settings")}>
                <Text style={styles.btnOutlineText}>Settings</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.secTitle}>Needs your attention</Text>
            <View style={styles.grid}>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Bookings")}>
                <Text style={styles.muted}>Awaiting Admin OTP</Text>
                <Text style={styles.bigNum}>{s.awaiting_otp || 0}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Bookings")}>
                <Text style={styles.muted}>Estimate Approvals</Text>
                <Text style={styles.bigNum}>{s.awaiting_estimate_approval || 0}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Partners")}>
                <Text style={styles.muted}>Pending KYC</Text>
                <Text style={styles.bigNum}>{s.pending_kyc || 0}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Available partners")}>
                <Text style={styles.muted}>Available Today</Text>
                <Text style={styles.bigNum}>{availablePartnersList.length}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.secTitle}>Leads and jobs</Text>
            <View style={styles.grid}>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Bookings")}>
                <Text style={styles.muted}>Total Bookings</Text>
                <Text style={styles.bigNum}>{bookings.length}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Invoices")}>
                <Text style={styles.muted}>Completed Jobs</Text>
                <Text style={styles.bigNum}>{completedBookings.length}</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.secTitle}>Money</Text>
            <View style={styles.grid}>
              <View style={styles.tile}>
                <Text style={styles.muted}>Acceptance Comm.</Text>
                <Text style={[styles.bigNum, { color: OC.greenDark }]}>
                  ₹{Number(s.total_acceptance_comm || 0).toFixed(0)}
                </Text>
              </View>
              <View style={styles.tile}>
                <Text style={styles.muted}>Completion Comm.</Text>
                <Text style={[styles.bigNum, { color: OC.greenDark }]}>
                  ₹{Number(s.total_completion_comm || 0).toFixed(0)}
                </Text>
              </View>
            </View>

            <Text style={styles.secTitle}>Recent activity</Text>
            <View style={styles.card}>
              {logs.slice(0, 6).map((l, idx) => (
                <Text key={idx} style={styles.logLine}>
                  • {l.action} ({l.actor_type})
                </Text>
              ))}
              {logs.length === 0 && (
                <Text style={styles.muted}>{syncing ? "Loading recent activity..." : "No activity yet."}</Text>
              )}
            </View>
          </View>
        )}

        {tab === "Bookings" && (
          <View>
            <TouchableOpacity
              style={[styles.btnPrimary, { marginBottom: 12, justifyContent: "center" }]}
              onPress={() => setShowBookingForm(!showBookingForm)}
            >
              <Ionicons name={showBookingForm ? "close-circle-outline" : "add-circle-outline"} size={17} color="#fff" />
              <Text style={styles.btnPrimaryText}>
                {showBookingForm ? "Close Booking Form" : "New Phone Booking"}
              </Text>
            </TouchableOpacity>

            {showBookingForm && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Create Phone Booking & Auto-Dispatch</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Customer Name *"
                  value={bf.customer_name}
                  onChangeText={(v) => setBf({ ...bf, customer_name: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Customer Mobile (Optional, Hidden from Partner)"
                  keyboardType="phone-pad"
                  value={bf.mobile}
                  onChangeText={(v) => setBf({ ...bf, mobile: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Complete Address *"
                  value={bf.address}
                  onChangeText={(v) => setBf({ ...bf, address: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Location / Hub (e.g. Noida, Indirapuram)"
                  value={bf.hub_area}
                  onChangeText={(v) => setBf({ ...bf, hub_area: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Customer Problem"
                  value={bf.customer_problem}
                  onChangeText={(v) => setBf({ ...bf, customer_problem: v })}
                />
                <TouchableOpacity style={[styles.btnPrimary, { justifyContent: "center" }]} onPress={handleCreateBooking}>
                  <Text style={styles.btnPrimaryText}>Save & Send to Partners</Text>
                </TouchableOpacity>
              </View>
            )}

            {estimates.filter((e) => e.status === "SUBMITTED").map((e) => (
              <View key={`est-${e.id}`} style={[styles.card, { borderColor: OC.brand }]}>
                <Text style={styles.cardTitle}>Estimate Approval Needed • Job #{e.order_id}</Text>
                <Text style={styles.muted}>Partner: {e.partner_name} • Total: ₹{Number(e.total_amount || 0).toFixed(0)}</Text>
                <View style={styles.row}>
                  <TouchableOpacity style={styles.btnGreen} onPress={() => handleEstimate(e.id, "APPROVED")}>
                    <Text style={styles.btnPrimaryText}>Approve Estimate</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnRed} onPress={() => handleEstimate(e.id, "REJECTED")}>
                    <Text style={styles.btnPrimaryText}>Reject</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {payments.filter((py) => py.status === "PENDING_VERIFICATION").map((py) => (
              <View key={`pay-${py.id}`} style={[styles.card, { borderColor: OC.greenDark }]}>
                <Text style={styles.cardTitle}>Verify Payment • ₹{Number(py.amount || 0).toFixed(0)} ({py.payment_mode})</Text>
                <Text style={styles.muted}>Job #{py.order_id} • Partner: {py.partner_name}</Text>
                <View style={styles.row}>
                  <TouchableOpacity style={styles.btnGreen} onPress={() => handlePayment(py.id, "VERIFIED")}>
                    <Text style={styles.btnPrimaryText}>Verify Payment</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnRed} onPress={() => handlePayment(py.id, "DISPUTED")}>
                    <Text style={styles.btnPrimaryText}>Dispute</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {bookings.map((b) => (
              <View key={b.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>
                    #{b.order_id} • {b.category || "Service"}
                  </Text>
                  <Text style={styles.badge}>{b.job_status || b.working_status}</Text>
                </View>
                <Text style={styles.muted}>
                  {b.customer_name} {b.mobile ? `• ${b.mobile}` : ""}
                </Text>
                <Text style={styles.muted}>{b.address}</Text>
                {b.partner_name && (
                  <Text style={{ color: OC.brand, fontWeight: "600", marginTop: 4 }}>
                    Partner: {b.partner_name} ({b.partner_code})
                  </Text>
                )}
                {b.active_otp && (
                  <Text style={{ color: OC.greenDark, fontWeight: "700", marginTop: 4 }}>
                    Active OTP: {b.active_otp}
                  </Text>
                )}
                <View style={styles.row}>
                  {b.job_status === "SELFIE_VERIFIED" && (
                    <TouchableOpacity style={styles.btnPrimary} onPress={() => handleGenerateOtp(b.id)}>
                      <Text style={styles.btnPrimaryText}>Generate OTP</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    style={styles.btnOutline}
                    onPress={() =>
                      Linking.openURL(
                        `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(b.address || "")}`
                      )
                    }
                  >
                    <Text style={styles.btnOutlineText}>Directions</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === "Invoices" && (
          <View>
            {completedBookings.length === 0 && (
              <View style={styles.card}>
                <Text style={styles.muted}>No completed invoices yet.</Text>
              </View>
            )}
            {completedBookings.map((b) => (
              <View key={b.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>Invoice OC-{b.order_id}</Text>
                  <Text style={styles.badge}>₹{Number(b.total || 0).toFixed(0)}</Text>
                </View>
                <Text style={styles.muted}>Customer: {b.customer_name}</Text>
                <Text style={styles.muted}>Service: {b.category || "Service"}</Text>
                <Text style={styles.muted}>Partner: {b.partner_name || "OMAA Partner"}</Text>
                {b.mobile ? (
                  <View style={styles.row}>
                    <TouchableOpacity
                      style={styles.btnGreen}
                      onPress={() => {
                        const msg = `*OMAA Company*\nInvoice OC-${b.order_id}\nCustomer: ${b.customer_name}\nService: ${b.category || "Service"}\nTotal: ₹${b.total || 0}\nThank you!`;
                        const num = String(b.mobile).replace(/\D/g, "");
                        const phone = num.length === 10 ? `91${num}` : num;
                        Linking.openURL(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`);
                      }}
                    >
                      <Text style={styles.btnPrimaryText}>WhatsApp Invoice</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        )}

        {tab === "History" && (
          <View>
            <View style={[styles.row, { marginBottom: 12 }]}>
              {(["Accepted", "Completed", "Cancelled"] as const).map((hf) => (
                <TouchableOpacity
                  key={hf}
                  style={historyFilter === hf ? styles.btnPrimary : styles.btnOutline}
                  onPress={() => setHistoryFilter(hf)}
                >
                  <Text style={historyFilter === hf ? styles.btnPrimaryText : styles.btnOutlineText}>{hf}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {bookings
              .filter((b) => {
                const st = b.job_status || "";
                if (historyFilter === "Completed") return ["WORK_COMPLETED", "PAYMENT_RECORDED", "CLOSED"].includes(st);
                if (historyFilter === "Cancelled") return st === "CANCELLED";
                return !["WORK_COMPLETED", "PAYMENT_RECORDED", "CLOSED", "CANCELLED"].includes(st);
              })
              .map((b) => (
                <View key={b.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>#{b.order_id} • {b.category || "Service"}</Text>
                    <Text style={styles.badge}>{b.job_status || b.working_status}</Text>
                  </View>
                  <Text style={styles.muted}>{b.customer_name} • {b.address}</Text>
                  {b.partner_name && <Text style={styles.muted}>Partner: {b.partner_name}</Text>}
                </View>
              ))}
          </View>
        )}

        {tab === "Partners" && (
          <View>
            <View style={[styles.row, { marginBottom: 10 }]}>
              {(["All", "Approved", "Pending"] as const).map((f) => (
                <TouchableOpacity
                  key={f}
                  style={partnerFilter === f ? styles.btnPrimary : styles.btnOutline}
                  onPress={() => setPartnerFilter(f)}
                >
                  <Text style={partnerFilter === f ? styles.btnPrimaryText : styles.btnOutlineText}>{f}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.btnPrimary, { marginBottom: 12, justifyContent: "center" }]}
              onPress={() => setShowPartnerForm(!showPartnerForm)}
            >
              <Ionicons name={showPartnerForm ? "close-circle-outline" : "person-add-outline"} size={17} color="#fff" />
              <Text style={styles.btnPrimaryText}>
                {showPartnerForm ? "Close Partner Form" : "Register Partner (With KYC)"}
              </Text>
            </TouchableOpacity>

            {showPartnerForm && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Add New Partner (Auto-Approved)</Text>
                <TextInput style={styles.input} placeholder="Full Name *" value={pf.full_name} onChangeText={(v) => setPf({ ...pf, full_name: v })} />
                <TextInput style={styles.input} placeholder="10-Digit Mobile *" keyboardType="phone-pad" value={pf.mobile} onChangeText={(v) => setPf({ ...pf, mobile: v })} />
                <TextInput style={styles.input} placeholder="Login Password *" value={pf.password} onChangeText={(v) => setPf({ ...pf, password: v })} />
                <TextInput style={styles.input} placeholder="Location / Hub (e.g. Noida) *" value={pf.service_area} onChangeText={(v) => setPf({ ...pf, service_area: v })} />
                <TextInput style={styles.input} placeholder="Aadhaar / PAN Number" value={pf.doc_number} onChangeText={(v) => setPf({ ...pf, doc_number: v })} />
                <TouchableOpacity style={[styles.btnPrimary, { justifyContent: "center" }]} onPress={handleCreatePartner}>
                  <Text style={styles.btnPrimaryText}>Create Partner</Text>
                </TouchableOpacity>
              </View>
            )}

            {partners
              .filter((p) => {
                if (partnerFilter === "Approved") return p.kyc_status === "APPROVED";
                if (partnerFilter === "Pending") return p.kyc_status !== "APPROVED";
                return true;
              })
              .map((p) => (
                <View key={p.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>{p.full_name}</Text>
                    <Text style={styles.badge}>{p.kyc_status}</Text>
                  </View>
                  <Text style={styles.muted}>{p.partner_code} • {p.mobile}</Text>
                  <Text style={styles.muted}>Hub: {p.service_area || p.address} • Wallet: ₹{Number(p.wallet_balance || 0).toFixed(0)}</Text>
                  <View style={styles.row}>
                    {p.kyc_status !== "APPROVED" && (
                      <TouchableOpacity style={styles.btnGreen} onPress={() => handleKyc(p.id, "APPROVED")}>
                        <Text style={styles.btnPrimaryText}>Approve KYC</Text>
                      </TouchableOpacity>
                    )}
                    {p.kyc_status !== "REJECTED" && (
                      <TouchableOpacity style={styles.btnOutline} onPress={() => handleKyc(p.id, "REJECTED")}>
                        <Text style={styles.btnOutlineText}>Reject</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))}
          </View>
        )}

        {tab === "Available partners" && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{availablePartnersList.length} of {partners.length} Partners Available</Text>
            </View>
            {availablePartnersList.map((p) => (
              <View key={p.id} style={styles.card}>
                <Text style={styles.cardTitle}>{p.full_name}</Text>
                <Text style={styles.muted}>{p.mobile} • Hub: {p.service_area || "N/A"}</Text>
                <Text style={styles.muted}>Categories: {p.category_names || "All"} • Wallet: ₹{Number(p.wallet_balance || 0).toFixed(0)}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === "Availability" && (
          <View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Monthly Partner Availability ({availMonth})</Text>
              <Text style={styles.muted}>Green: Available • Red: Unavailable • Grey: Not Marked</Text>
            </View>
            {availPartners.map((p) => {
              const dates = p.dates || {};
              const availCount = Object.values(dates).filter((d: any) => d.status === "AVAILABLE").length;
              const unavailCount = Object.values(dates).filter((d: any) => d.status === "UNAVAILABLE").length;
              return (
                <View key={p.id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Text style={styles.cardTitle}>{p.full_name}</Text>
                    <Text style={styles.badge}>{p.submitted_at ? "Submitted" : "Pending"}</Text>
                  </View>
                  <Text style={styles.muted}>Hub: {p.service_area || "N/A"} • {p.category_names}</Text>
                  <Text style={{ color: OC.greenDark, fontWeight: "600", marginTop: 4, fontSize: 12 }}>
                    Available Days: {availCount} • Unavailable Days: {unavailCount}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {tab === "Wallet" && (
          <View>
            {partners.map((p) => (
              <View key={p.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>{p.full_name}</Text>
                  <Text style={styles.badge}>₹{Number(p.wallet_balance || 0).toFixed(0)}</Text>
                </View>
                <Text style={styles.muted}>{p.partner_code} • {p.mobile}</Text>
                <View style={styles.row}>
                  <TouchableOpacity style={styles.btnPrimary} onPress={() => handleWallet(p.id, "RECHARGE", 500)}>
                    <Text style={styles.btnPrimaryText}>+ ₹500 Recharge</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.btnOutline} onPress={() => handleWallet(p.id, "RECHARGE", 1000)}>
                    <Text style={styles.btnOutlineText}>+ ₹1000</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === "Alerts" && (
          <View>
            {logs.map((l, idx) => (
              <View key={idx} style={styles.card}>
                <Text style={styles.cardTitle}>{l.action}</Text>
                <Text style={styles.muted}>{l.actor_type} • {String(l.created_at || "").slice(0, 19)}</Text>
              </View>
            ))}
            {logs.length === 0 && (
              <View style={styles.card}>
                <Text style={styles.muted}>No alerts yet.</Text>
              </View>
            )}
          </View>
        )}

        {tab === "Settings" && (
          <View style={{ gap: 12 }}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>GST Settings</Text>
              <Text style={styles.label}>GST Rate (%)</Text>
              <TextInput style={styles.input} keyboardType="numeric" value={gst.rate} onChangeText={(v) => setGst({ ...gst, rate: v })} />
              <Text style={styles.label}>GSTIN</Text>
              <TextInput style={styles.input} placeholder="15-character GSTIN" value={gst.gstin} onChangeText={(v) => setGst({ ...gst, gstin: v })} />
            </View>

            {settings && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Charges, GPS & Warranty Settings</Text>
                <Text style={styles.label}>Visit Charge (₹)</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={String(settings.visit_charge ?? 149)} onChangeText={(v) => setSettings({ ...settings, visit_charge: Number(v) || 0 })} />
                <Text style={styles.label}>Partners Per Lead Wave</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={String(settings.lead_batch_size ?? 3)} onChangeText={(v) => setSettings({ ...settings, lead_batch_size: Number(v) || 1 })} />
                <Text style={styles.label}>GPS Radius (Meters)</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={String(settings.gps_verification_radius_m ?? 500)} onChangeText={(v) => setSettings({ ...settings, gps_verification_radius_m: Number(v) || 100 })} />
                <Text style={styles.label}>Service Warranty (Days)</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={String(settings.default_service_warranty_days ?? 45)} onChangeText={(v) => setSettings({ ...settings, default_service_warranty_days: Number(v) || 45 })} />
                <Text style={styles.label}>Parts Warranty (Days)</Text>
                <TextInput style={styles.input} keyboardType="numeric" value={String(settings.default_parts_warranty_days ?? 90)} onChangeText={(v) => setSettings({ ...settings, default_parts_warranty_days: Number(v) || 90 })} />
                <TouchableOpacity style={[styles.btnPrimary, { justifyContent: "center" }]} onPress={handleSaveSettings}>
                  <Text style={styles.btnPrimaryText}>Save Settings</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: OC.bg, paddingTop: Platform.OS === "android" ? RNStatusBar.currentHeight || 0 : 0 },
  header: { backgroundColor: OC.brand, paddingHorizontal: 14, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  headerLogo: { width: 36, height: 36, backgroundColor: "#fff", borderRadius: 10 },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  headerSub: { color: "#c7d2fe", fontSize: 11, fontWeight: "500" },
  headerBtn: { backgroundColor: "#fff", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, flexDirection: "row", alignItems: "center", gap: 4 },
  headerBtnText: { color: OC.brand, fontWeight: "700", fontSize: 12 },
  navWrap: { backgroundColor: OC.card, borderBottomWidth: 1, borderBottomColor: OC.line },
  navTab: { paddingHorizontal: 13, paddingVertical: 11, flexDirection: "row", alignItems: "center", gap: 5 },
  navTabActive: { borderBottomWidth: 3, borderBottomColor: OC.brand },
  navTabText: { color: OC.muted, fontWeight: "600", fontSize: 13 },
  navTabTextActive: { color: OC.brand },
  main: { flex: 1, padding: 14 },
  secTitle: { fontSize: 14, fontWeight: "700", color: OC.ink, marginTop: 16, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { width: "48%", backgroundColor: OC.card, borderWidth: 1, borderColor: OC.line, borderRadius: 14, padding: 14, shadowColor: "#1e293b", shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  bigNum: { fontSize: 24, fontWeight: "800", color: OC.brand, marginTop: 4 },
  card: { backgroundColor: OC.card, borderWidth: 1, borderColor: OC.line, borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: "#1e293b", shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  cardTitle: { fontSize: 15, fontWeight: "700", color: OC.ink, flex: 1 },
  badge: { backgroundColor: OC.tint, color: OC.brand, fontSize: 11, fontWeight: "700", paddingHorizontal: 9, paddingVertical: 3, borderRadius: 12 },
  muted: { color: OC.muted, fontSize: 13 },
  logLine: { color: OC.ink, fontSize: 13, marginBottom: 4 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  btnPrimary: { backgroundColor: OC.brand, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 5 },
  btnPrimaryText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  btnOutline: { backgroundColor: OC.card, borderWidth: 1, borderColor: OC.brand, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, flexDirection: "row", alignItems: "center", gap: 5 },
  btnOutlineText: { color: OC.brand, fontWeight: "600", fontSize: 13 },
  btnGreen: { backgroundColor: OC.greenDark, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, alignItems: "center" },
  btnRed: { backgroundColor: OC.red, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 10, alignItems: "center" },
  input: { borderWidth: 1, borderColor: OC.line, borderRadius: 10, padding: 11, fontSize: 14, marginBottom: 8, color: OC.ink, backgroundColor: OC.card },
  label: { fontSize: 13, fontWeight: "600", color: OC.ink, marginBottom: 4, marginTop: 6 },
});
