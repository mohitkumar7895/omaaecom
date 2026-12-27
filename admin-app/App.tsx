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
import { adminRequest, getAdminCache, getAdminToken, setAdminToken } from "./src/api/client";
import LoginScreen from "./src/screens/LoginScreen";
import { OC_THEME } from "./src/theme";

type TabName =
  | "Dashboard"
  | "Bookings"
  | "Partners"
  | "Estimates"
  | "Payments"
  | "Wallet"
  | "Alerts"
  | "Settings";

const TABS: TabName[] = [
  "Dashboard",
  "Bookings",
  "Partners",
  "Estimates",
  "Payments",
  "Wallet",
  "Alerts",
  "Settings",
];

export default function App() {
  const [booting, setBooting] = useState(true);
  const [admin, setAdmin] = useState<any>(null);
  const [tab, setTab] = useState<TabName>("Dashboard");
  const [refreshing, setRefreshing] = useState(false);

  const [overview, setOverview] = useState<any>(null);
  const [partners, setPartners] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [estimates, setEstimates] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  // New Phone Booking form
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

  // New Partner form
  const [showPartnerForm, setShowPartnerForm] = useState(false);
  const [pf, setPf] = useState({
    full_name: "",
    mobile: "",
    password: "",
    service_area: "",
    category_id: "",
    doc_type: "AADHAAR",
    doc_number: "",
  });

  const loadAll = async () => {
    setRefreshing(true);
    try {
      const [ov, pt, bk, es, py, st] = await Promise.all([
        adminRequest("/admin/partner-ops/overview"),
        adminRequest("/admin/partner-ops/partners"),
        adminRequest("/admin/partner-ops/bookings"),
        adminRequest("/admin/partner-ops/estimates"),
        adminRequest("/admin/partner-ops/payments"),
        adminRequest("/admin/partner-ops/settings"),
      ]);
      if (ov?.success) setOverview(ov);
      if (pt?.success) setPartners(pt.partners || []);
      if (bk?.success) {
        setBookings(bk.bookings || []);
        setCategories(bk.categories || []);
      }
      if (es?.success) setEstimates(es.estimates || []);
      if (py?.success) setPayments(py.payments || []);
      if (st?.success) setSettings(st.settings);
    } catch (e: any) {
      if (e?.status === 401) {
        await setAdminToken(null);
        setAdmin(null);
      } else {
        Alert.alert("Sync Error", e.message || "Could not load data");
      }
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    (async () => {
      const [tok, cached] = await Promise.all([getAdminToken(), getAdminCache()]);
      if (tok && cached) {
        setAdmin(cached);
        setBooting(false);
        loadAll();
      } else {
        setBooting(false);
      }
    })();
  }, []);

  if (booting) {
    return <View style={{ flex: 1, backgroundColor: OC_THEME.brand }} />;
  }

  if (!admin) {
    return (
      <LoginScreen
        onLoggedIn={(a) => {
          setAdmin(a);
          loadAll();
        }}
      />
    );
  }

  const s = overview?.summary || {};
  const logs: any[] = overview?.recent_logs || [];

  const handleCreateBooking = async () => {
    if (!bf.customer_name || !bf.mobile || !bf.address) {
      return Alert.alert("Required", "Customer name, mobile, and address are required.");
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
        category_id: "",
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
        body: { estimate_id, decision, customer_approval_note: "Approved via OC Admin App" },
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
      Alert.alert("Saved", "Super Admin settings updated!");
      loadAll();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor={OC_THEME.brand} />

      {/* Header matching OC Partner Admin HTML */}
      <View style={styles.header}>
        <Image source={require("./assets/logoomaa.webp")} style={styles.headerLogo} resizeMode="contain" />
        <Text style={styles.headerTitle}>OC Partner Admin</Text>
        <TouchableOpacity style={styles.headerBtn} onPress={loadAll}>
          <Text style={styles.headerBtnText}>Refresh</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.headerBtn} onPress={() => setTab("Alerts")}>
          <Text style={styles.headerBtnText}>Alerts {logs.length}</Text>
        </TouchableOpacity>
      </View>

      {/* Horizontal Nav Tabs */}
      <View style={styles.navWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {TABS.map((t) => {
            const active = tab === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => setTab(t)}
                style={[styles.navTab, active && styles.navTabActive]}
              >
                <Text style={[styles.navTabText, active && styles.navTabTextActive]}>{t}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.main}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadAll} />}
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
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Estimates")}>
                <Text style={styles.muted}>Estimate Approvals</Text>
                <Text style={styles.bigNum}>{s.awaiting_estimate_approval || 0}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Partners")}>
                <Text style={styles.muted}>Pending KYC</Text>
                <Text style={styles.bigNum}>{s.pending_kyc || 0}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tile} onPress={() => setTab("Partners")}>
                <Text style={styles.muted}>Active / Online</Text>
                <Text style={styles.bigNum}>
                  {s.active_partners || 0}/{s.online_partners || 0}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.secTitle}>Money</Text>
            <View style={styles.grid}>
              <View style={styles.tile}>
                <Text style={styles.muted}>Acceptance Comm.</Text>
                <Text style={styles.bigNum}>₹{Number(s.total_acceptance_comm || 0).toFixed(0)}</Text>
              </View>
              <View style={styles.tile}>
                <Text style={styles.muted}>Completion Comm.</Text>
                <Text style={styles.bigNum}>₹{Number(s.total_completion_comm || 0).toFixed(0)}</Text>
              </View>
            </View>

            <Text style={styles.secTitle}>Recent activity</Text>
            <View style={styles.card}>
              {logs.slice(0, 6).map((l, idx) => (
                <Text key={idx} style={styles.logLine}>
                  • {l.action} ({l.actor_type})
                </Text>
              ))}
              {logs.length === 0 && <Text style={styles.muted}>No activity yet.</Text>}
            </View>
          </View>
        )}

        {tab === "Bookings" && (
          <View>
            <TouchableOpacity
              style={[styles.btnPrimary, { marginBottom: 12 }]}
              onPress={() => setShowBookingForm(!showBookingForm)}
            >
              <Text style={styles.btnPrimaryText}>
                {showBookingForm ? "Close Booking Form" : "+ New Phone Booking"}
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
                  placeholder="Customer Mobile (Hidden from Partner) *"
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
                <TouchableOpacity style={styles.btnPrimary} onPress={handleCreateBooking}>
                  <Text style={styles.btnPrimaryText}>Save & Send to Partners</Text>
                </TouchableOpacity>
              </View>
            )}

            {bookings.map((b) => (
              <View key={b.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>
                    #{b.order_id} • {b.category || "Service"}
                  </Text>
                  <Text style={styles.badge}>{b.job_status || b.working_status}</Text>
                </View>
                <Text style={styles.muted}>
                  {b.customer_name} • {b.mobile}
                </Text>
                <Text style={styles.muted}>{b.address}</Text>
                {b.partner_name && (
                  <Text style={{ color: OC_THEME.brand, fontWeight: "600", marginTop: 4 }}>
                    Partner: {b.partner_name} ({b.partner_code})
                  </Text>
                )}
                {b.active_otp && (
                  <Text style={{ color: OC_THEME.green, fontWeight: "700", marginTop: 4 }}>
                    Active OTP: {b.active_otp}
                  </Text>
                )}
                <View style={styles.row}>
                  {b.job_status === "SELFIE_VERIFIED" && (
                    <TouchableOpacity
                      style={styles.btnPrimary}
                      onPress={() => handleGenerateOtp(b.id)}
                    >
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

        {tab === "Partners" && (
          <View>
            <TouchableOpacity
              style={[styles.btnPrimary, { marginBottom: 12 }]}
              onPress={() => setShowPartnerForm(!showPartnerForm)}
            >
              <Text style={styles.btnPrimaryText}>
                {showPartnerForm ? "Close Partner Form" : "+ Register Partner (With KYC)"}
              </Text>
            </TouchableOpacity>

            {showPartnerForm && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Add New Partner (Auto-Approved)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Full Name *"
                  value={pf.full_name}
                  onChangeText={(v) => setPf({ ...pf, full_name: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="10-Digit Mobile *"
                  keyboardType="phone-pad"
                  value={pf.mobile}
                  onChangeText={(v) => setPf({ ...pf, mobile: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Login Password *"
                  value={pf.password}
                  onChangeText={(v) => setPf({ ...pf, password: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Location / Hub (e.g. Noida) *"
                  value={pf.service_area}
                  onChangeText={(v) => setPf({ ...pf, service_area: v })}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Aadhaar / PAN Number"
                  value={pf.doc_number}
                  onChangeText={(v) => setPf({ ...pf, doc_number: v })}
                />
                <TouchableOpacity style={styles.btnPrimary} onPress={handleCreatePartner}>
                  <Text style={styles.btnPrimaryText}>Create Partner</Text>
                </TouchableOpacity>
              </View>
            )}

            {partners.map((p) => (
              <View key={p.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>{p.full_name}</Text>
                  <Text style={styles.badge}>{p.kyc_status}</Text>
                </View>
                <Text style={styles.muted}>
                  {p.partner_code} • {p.mobile}
                </Text>
                <Text style={styles.muted}>
                  Hub: {p.service_area || p.address} • Wallet: ₹{Number(p.wallet_balance || 0).toFixed(0)}
                </Text>
                <View style={styles.row}>
                  {p.kyc_status !== "APPROVED" && (
                    <TouchableOpacity
                      style={styles.btnGreen}
                      onPress={() => handleKyc(p.id, "APPROVED")}
                    >
                      <Text style={styles.btnPrimaryText}>Approve KYC</Text>
                    </TouchableOpacity>
                  )}
                  {p.kyc_status !== "REJECTED" && (
                    <TouchableOpacity
                      style={styles.btnOutline}
                      onPress={() => handleKyc(p.id, "REJECTED")}
                    >
                      <Text style={styles.btnOutlineText}>Reject</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {tab === "Estimates" && (
          <View>
            {estimates.length === 0 && (
              <View style={styles.card}>
                <Text style={styles.muted}>No estimates pending or recorded.</Text>
              </View>
            )}
            {estimates.map((e) => (
              <View key={e.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>
                    Estimate #{e.id} (Job #{e.order_id})
                  </Text>
                  <Text style={styles.badge}>{e.status}</Text>
                </View>
                <Text style={styles.muted}>
                  Partner: {e.partner_name} • Total: ₹{Number(e.total_amount || 0).toFixed(0)}
                </Text>
                {e.status === "SUBMITTED" && (
                  <View style={styles.row}>
                    <TouchableOpacity
                      style={styles.btnGreen}
                      onPress={() => handleEstimate(e.id, "APPROVED")}
                    >
                      <Text style={styles.btnPrimaryText}>Approve Estimate</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.btnRed}
                      onPress={() => handleEstimate(e.id, "REJECTED")}
                    >
                      <Text style={styles.btnPrimaryText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {tab === "Payments" && (
          <View>
            {payments.length === 0 && (
              <View style={styles.card}>
                <Text style={styles.muted}>No payments recorded yet.</Text>
              </View>
            )}
            {payments.map((py) => (
              <View key={py.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>
                    ₹{Number(py.amount || 0).toFixed(0)} ({py.payment_mode})
                  </Text>
                  <Text style={styles.badge}>{py.status}</Text>
                </View>
                <Text style={styles.muted}>
                  Job #{py.order_id} • Partner: {py.partner_name}
                </Text>
                {py.status === "PENDING_VERIFICATION" && (
                  <View style={styles.row}>
                    <TouchableOpacity
                      style={styles.btnGreen}
                      onPress={() => handlePayment(py.id, "VERIFIED")}
                    >
                      <Text style={styles.btnPrimaryText}>Verify Payment</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.btnRed}
                      onPress={() => handlePayment(py.id, "DISPUTED")}
                    >
                      <Text style={styles.btnPrimaryText}>Dispute</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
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
                <Text style={styles.muted}>
                  {p.partner_code} • {p.mobile}
                </Text>
                <View style={styles.row}>
                  <TouchableOpacity
                    style={styles.btnPrimary}
                    onPress={() => handleWallet(p.id, "RECHARGE", 500)}
                  >
                    <Text style={styles.btnPrimaryText}>+ ₹500 Recharge</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.btnOutline}
                    onPress={() => handleWallet(p.id, "RECHARGE", 1000)}
                  >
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
                <Text style={styles.muted}>
                  {l.actor_type} • {String(l.created_at || "").slice(0, 19)}
                </Text>
              </View>
            ))}
            {logs.length === 0 && (
              <View style={styles.card}>
                <Text style={styles.muted}>No alerts yet.</Text>
              </View>
            )}
          </View>
        )}

        {tab === "Settings" && settings && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Charges, GPS & Warranty Settings</Text>
            <Text style={styles.label}>Visit Charge (₹)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(settings.visit_charge ?? 149)}
              onChangeText={(v) => setSettings({ ...settings, visit_charge: Number(v) || 0 })}
            />
            <Text style={styles.label}>Partners Per Lead Wave</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(settings.lead_batch_size ?? 3)}
              onChangeText={(v) => setSettings({ ...settings, lead_batch_size: Number(v) || 1 })}
            />
            <Text style={styles.label}>GPS Radius (Meters)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(settings.gps_verification_radius_m ?? 500)}
              onChangeText={(v) =>
                setSettings({ ...settings, gps_verification_radius_m: Number(v) || 100 })
              }
            />
            <Text style={styles.label}>Service Warranty (Days)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(settings.default_service_warranty_days ?? 45)}
              onChangeText={(v) =>
                setSettings({ ...settings, default_service_warranty_days: Number(v) || 45 })
              }
            />
            <Text style={styles.label}>Parts Warranty (Days)</Text>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(settings.default_parts_warranty_days ?? 90)}
              onChangeText={(v) =>
                setSettings({ ...settings, default_parts_warranty_days: Number(v) || 90 })
              }
            />
            <TouchableOpacity style={styles.btnPrimary} onPress={handleSaveSettings}>
              <Text style={styles.btnPrimaryText}>Save Settings</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 32 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: OC_THEME.bg,
    paddingTop: Platform.OS === "android" ? RNStatusBar.currentHeight || 0 : 0,
  },
  header: {
    backgroundColor: OC_THEME.brand,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerLogo: {
    width: 34,
    height: 34,
    backgroundColor: "#fff",
    borderRadius: 8,
  },
  headerTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "700",
    flex: 1,
  },
  headerBtn: {
    backgroundColor: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  headerBtnText: {
    color: OC_THEME.brand,
    fontWeight: "700",
    fontSize: 12,
  },
  navWrap: {
    backgroundColor: OC_THEME.card,
    borderBottomWidth: 1,
    borderBottomColor: OC_THEME.line,
  },
  navTab: {
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  navTabActive: {
    borderBottomWidth: 3,
    borderBottomColor: OC_THEME.brand,
  },
  navTabText: {
    color: OC_THEME.muted,
    fontWeight: "600",
    fontSize: 14,
  },
  navTabTextActive: {
    color: OC_THEME.brand,
  },
  main: {
    flex: 1,
    padding: 14,
  },
  secTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: OC_THEME.ink,
    marginTop: 14,
    marginBottom: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tile: {
    width: "48%",
    backgroundColor: OC_THEME.card,
    borderWidth: 1,
    borderColor: OC_THEME.line,
    borderRadius: 12,
    padding: 12,
  },
  bigNum: {
    fontSize: 24,
    fontWeight: "700",
    color: OC_THEME.brand,
    marginTop: 4,
  },
  card: {
    backgroundColor: OC_THEME.card,
    borderWidth: 1,
    borderColor: OC_THEME.line,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: OC_THEME.ink,
    flex: 1,
  },
  badge: {
    backgroundColor: OC_THEME.tint,
    color: OC_THEME.brand,
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  muted: {
    color: OC_THEME.muted,
    fontSize: 13,
  },
  logLine: {
    color: OC_THEME.ink,
    fontSize: 13,
    marginBottom: 4,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  btnPrimary: {
    backgroundColor: OC_THEME.brand,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  btnPrimaryText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 13,
  },
  btnOutline: {
    backgroundColor: OC_THEME.card,
    borderWidth: 1,
    borderColor: OC_THEME.brand,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  btnOutlineText: {
    color: OC_THEME.brand,
    fontWeight: "600",
    fontSize: 13,
  },
  btnGreen: {
    backgroundColor: OC_THEME.green,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  btnRed: {
    backgroundColor: OC_THEME.red,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: "center",
  },
  input: {
    borderWidth: 1,
    borderColor: OC_THEME.line,
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    marginBottom: 8,
    color: OC_THEME.ink,
    backgroundColor: OC_THEME.card,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: OC_THEME.ink,
    marginBottom: 4,
    marginTop: 6,
  },
});
