import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import { apiRequest, setPartnerToken } from "../api/client";
import FormInput from "../components/FormInput";
import CameraCaptureModal from "../components/CameraCaptureModal";

const FALLBACK_CATEGORIES = [
  { id: 1, title: "AC Repair & Service" },
  { id: 2, title: "RO Water Purifier" },
  { id: 3, title: "Washing Machine" },
  { id: 4, title: "Refrigerator" },
  { id: 5, title: "Microwave & Chimney" },
];

const EXPERIENCE_OPTIONS = ["1-2 Years", "3-5 Years", "5-10 Years", "10+ Years"];

export default function AuthScreen({ onAuthenticated }: { onAuthenticated: (partner: any) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Login state
  const [mobile, setMobile] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [resendTimer, setResendTimer] = useState(0);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // Categories fetched from Central Backend
  const [categories, setCategories] = useState<any[]>(FALLBACK_CATEGORIES);
  const [selectedCatIds, setSelectedCatIds] = useState<number[]>([1]);

  // Camera capture target
  const [cameraTarget, setCameraTarget] = useState<null | "profile" | "aadhaar" | "pan" | "cheque">(null);

  // All 10 SRS Registration + KYC fields
  const [reg, setReg] = useState({
    full_name: "",
    mobile: "",
    profile_photo_url: "",
    address: "",
    city: "Delhi NCR",
    service_area: "",
    experience_years: "3-5 Years",
    aadhaar_number: "",
    aadhaar_photo_url: "",
    pan_number: "",
    pan_photo_url: "",
    bank_account_holder: "",
    bank_name: "",
    bank_branch: "",
    bank_account_number: "",
    bank_ifsc: "",
    cancelled_cheque_url: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  });

  useEffect(() => {
    apiRequest("/partner/categories", { auth: false })
      .then((res) => {
        if (res?.categories?.length > 0) {
          setCategories(res.categories);
          setSelectedCatIds([Number(res.categories[0].id)]);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setInterval(() => setResendTimer((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [resendTimer]);

  const toggleCategory = (catId: number) => {
    setSelectedCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleSendOtp = async () => {
    setErrorBanner(null);
    const clean = mobile.replace(/\D/g, "");
    if (clean.length !== 10) {
      setErrorBanner("Please enter a valid 10-digit registered mobile number.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest("/partner/auth/send-otp", {
        method: "POST",
        auth: false,
        body: { mobile: clean },
      });
      setOtpSent(true);
      setResendTimer(30);
      if (res.dev_otp) setDevOtpHint(res.dev_otp);
    } catch (e: any) {
      setErrorBanner(e.message || "Unable to reach OMAA server.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorBanner(null);
    const clean = mobile.replace(/\D/g, "");
    if (otp.trim().length < 4) {
      setErrorBanner("Enter the 6-digit OTP.");
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest("/partner/auth/verify-otp", {
        method: "POST",
        auth: false,
        body: { mobile: clean, otp: otp.trim() },
      });
      await setPartnerToken(res.token);
      onAuthenticated(res.partner);
    } catch (e: any) {
      setErrorBanner(e.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setErrorBanner(null);
    const cleanMobile = reg.mobile.replace(/\D/g, "");
    const cleanEmergency = reg.emergency_contact_phone.replace(/\D/g, "");

    if (!reg.full_name.trim()) return setErrorBanner("Full Name is required.");
    if (cleanMobile.length !== 10) return setErrorBanner("Valid 10-digit Mobile Number is required.");
    if (!reg.address.trim()) return setErrorBanner("Complete Address is required.");
    if (selectedCatIds.length === 0) return setErrorBanner("Select at least one Service Category.");
    if (!reg.service_area.trim()) return setErrorBanner("Service Area is required.");
    if (!reg.aadhaar_number.trim() && !reg.pan_number.trim()) {
      return setErrorBanner("Enter Aadhaar or PAN number for KYC verification.");
    }
    if (!reg.bank_account_number.trim() || !reg.bank_ifsc.trim()) {
      return setErrorBanner("Bank Account Number and IFSC Code are required.");
    }
    if (cleanEmergency.length !== 10) {
      return setErrorBanner("Valid 10-digit Emergency Contact mobile is required.");
    }

    setLoading(true);
    try {
      const docs = [];
      if (reg.aadhaar_number.trim()) {
        docs.push({
          doc_type: "AADHAAR_FRONT",
          doc_number: reg.aadhaar_number.trim(),
          file_url: reg.aadhaar_photo_url || `pending://aadhaar-${cleanMobile}`,
        });
      }
      if (reg.pan_number.trim()) {
        docs.push({
          doc_type: "PAN",
          doc_number: reg.pan_number.trim().toUpperCase(),
          file_url: reg.pan_photo_url || `pending://pan-${cleanMobile}`,
        });
      }

      const res = await apiRequest("/partner/auth/register", {
        method: "POST",
        auth: false,
        body: {
          ...reg,
          mobile: cleanMobile,
          emergency_contact_phone: cleanEmergency,
          bank_ifsc: reg.bank_ifsc.trim().toUpperCase(),
          profile_photo_url: reg.profile_photo_url || null,
          cancelled_cheque_url: reg.cancelled_cheque_url || null,
          service_category_ids: selectedCatIds,
          documents: docs,
        },
      });
      await setPartnerToken(res.token);
      Alert.alert("Registration Submitted", res.message);
      onAuthenticated(res.partner);
    } catch (e: any) {
      setErrorBanner(e.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoCaptured = (dataUri: string) => {
    if (cameraTarget === "profile") setReg((p) => ({ ...p, profile_photo_url: dataUri }));
    if (cameraTarget === "aadhaar") setReg((p) => ({ ...p, aadhaar_photo_url: dataUri }));
    if (cameraTarget === "pan") setReg((p) => ({ ...p, pan_photo_url: dataUri }));
    if (cameraTarget === "cheque") setReg((p) => ({ ...p, cancelled_cheque_url: dataUri }));
    setCameraTarget(null);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandBox}>
          <View style={styles.brandBadge}>
            <Text style={styles.brandBadgeText}>OMAA COMPANY</Text>
          </View>
          <Text style={styles.brandTitle}>Partner App 2.0</Text>
          <Text style={styles.brandSub}>Service Jobs • Live Leads • Rate Card • Wallet</Text>
        </View>

        <View style={styles.switchRow}>
          <TouchableOpacity
            style={[styles.switchBtn, mode === "login" && styles.switchBtnActive]}
            onPress={() => { setMode("login"); setErrorBanner(null); }}
          >
            <Text style={[styles.switchText, mode === "login" && styles.switchTextActive]}>
              Partner Login
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.switchBtn, mode === "register" && styles.switchBtnActive]}
            onPress={() => { setMode("register"); setErrorBanner(null); }}
          >
            <Text style={[styles.switchText, mode === "register" && styles.switchTextActive]}>
              New Partner KYC
            </Text>
          </TouchableOpacity>
        </View>

        {errorBanner ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{errorBanner}</Text>
          </View>
        ) : null}

        {mode === "login" ? (
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Sign in with Registered Mobile</Text>
            <FormInput
              label="Mobile Number"
              required
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="Enter 10-digit mobile number"
              value={mobile}
              onChangeText={(v) => setMobile(v.replace(/\D/g, ""))}
              editable={!otpSent}
            />

            {otpSent && (
              <>
                <FormInput
                  label={`One-Time Password (OTP)${devOtpHint ? ` • Test: ${devOtpHint}` : ""}`}
                  required
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChangeText={(v) => setOtp(v.replace(/\D/g, ""))}
                />
                <View style={styles.otpLinksRow}>
                  <TouchableOpacity onPress={() => { setOtpSent(false); setOtp(""); }}>
                    <Text style={styles.linkText}>Change Mobile</Text>
                  </TouchableOpacity>
                  <TouchableOpacity disabled={resendTimer > 0} onPress={handleSendOtp}>
                    <Text style={[styles.linkText, resendTimer > 0 && { color: "#94A3B8" }]}>
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
              disabled={loading}
              onPress={otpSent ? handleVerifyOtp : handleSendOtp}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {otpSent ? "Verify OTP & Continue" : "Send Login OTP"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>1. Basic Profile & Photo</Text>
            <FormInput
              label="Full Name (As per Aadhaar)"
              required
              placeholder="e.g. Rajesh Kumar"
              value={reg.full_name}
              onChangeText={(v) => setReg({ ...reg, full_name: v })}
            />
            <FormInput
              label="Mobile Number"
              required
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={reg.mobile}
              onChangeText={(v) => setReg({ ...reg, mobile: v.replace(/\D/g, "") })}
            />

            <Text style={styles.fieldLabel}>Live Profile Photo (Used for Customer Face Verification)</Text>
            <View style={styles.uploadRow}>
              {reg.profile_photo_url ? (
                <Image source={{ uri: reg.profile_photo_url }} style={styles.thumb} />
              ) : null}
              <TouchableOpacity
                style={styles.uploadBtn}
                onPress={() => setCameraTarget("profile")}
              >
                <Text style={styles.uploadBtnText}>
                  {reg.profile_photo_url ? "Retake Profile Photo" : "📷 Capture Profile Selfie"}
                </Text>
              </TouchableOpacity>
            </View>

            <FormInput
              label="Residential Address"
              required
              multiline
              placeholder="House no., Street, Landmark"
              value={reg.address}
              onChangeText={(v) => setReg({ ...reg, address: v })}
            />
            <FormInput
              label="City"
              required
              placeholder="e.g. Noida / Delhi"
              value={reg.city}
              onChangeText={(v) => setReg({ ...reg, city: v })}
            />
            <FormInput
              label="Service Area / Preferred Zones"
              required
              placeholder="e.g. Noida Sector 62, Indirapuram"
              value={reg.service_area}
              onChangeText={(v) => setReg({ ...reg, service_area: v })}
            />

            <Text style={styles.sectionTitle}>2. Service Categories & Experience</Text>
            <Text style={styles.fieldLabel}>Select Your Service Categories *</Text>
            <View style={styles.chipWrap}>
              {categories.map((cat) => {
                const catId = Number(cat.id);
                const selected = selectedCatIds.includes(catId);
                return (
                  <TouchableOpacity
                    key={catId}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => toggleCategory(catId)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {selected ? "✓ " : ""}{cat.title}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.fieldLabel}>Service Experience *</Text>
            <View style={styles.chipWrap}>
              {EXPERIENCE_OPTIONS.map((exp) => {
                const selected = reg.experience_years === exp;
                return (
                  <TouchableOpacity
                    key={exp}
                    style={[styles.chip, selected && styles.chipSelected]}
                    onPress={() => setReg({ ...reg, experience_years: exp })}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{exp}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>3. Identity Documents (KYC)</Text>
            <FormInput
              label="Aadhaar Number"
              required
              keyboardType="number-pad"
              maxLength={12}
              placeholder="12-digit Aadhaar number"
              value={reg.aadhaar_number}
              onChangeText={(v) => setReg({ ...reg, aadhaar_number: v.replace(/\D/g, "") })}
            />
            <TouchableOpacity style={styles.docBtn} onPress={() => setCameraTarget("aadhaar")}>
              <Text style={styles.docBtnText}>
                {reg.aadhaar_photo_url ? "✓ Aadhaar Photo Captured (Tap to Retake)" : "📷 Capture Aadhaar Card Photo"}
              </Text>
            </TouchableOpacity>

            <FormInput
              label="PAN Card Number"
              autoCapitalize="characters"
              maxLength={10}
              placeholder="e.g. ABCDE1234F"
              value={reg.pan_number}
              onChangeText={(v) => setReg({ ...reg, pan_number: v.toUpperCase() })}
            />
            <TouchableOpacity style={styles.docBtn} onPress={() => setCameraTarget("pan")}>
              <Text style={styles.docBtnText}>
                {reg.pan_photo_url ? "✓ PAN Card Photo Captured (Tap to Retake)" : "📷 Capture PAN Card Photo"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>4. Bank Details</Text>
            <FormInput
              label="Account Holder Name"
              required
              placeholder="Name on bank passbook"
              value={reg.bank_account_holder}
              onChangeText={(v) => setReg({ ...reg, bank_account_holder: v })}
            />
            <FormInput
              label="Bank Name"
              required
              placeholder="e.g. State Bank of India"
              value={reg.bank_name}
              onChangeText={(v) => setReg({ ...reg, bank_name: v })}
            />
            <FormInput
              label="Branch Name"
              placeholder="e.g. Sector 62 Noida"
              value={reg.bank_branch}
              onChangeText={(v) => setReg({ ...reg, bank_branch: v })}
            />
            <FormInput
              label="Account Number"
              required
              keyboardType="number-pad"
              placeholder="Enter bank account number"
              value={reg.bank_account_number}
              onChangeText={(v) => setReg({ ...reg, bank_account_number: v.replace(/\D/g, "") })}
            />
            <FormInput
              label="IFSC Code"
              required
              autoCapitalize="characters"
              maxLength={11}
              placeholder="e.g. SBIN0001234"
              value={reg.bank_ifsc}
              onChangeText={(v) => setReg({ ...reg, bank_ifsc: v.toUpperCase() })}
            />
            <TouchableOpacity style={styles.docBtn} onPress={() => setCameraTarget("cheque")}>
              <Text style={styles.docBtnText}>
                {reg.cancelled_cheque_url ? "✓ Cancelled Cheque Captured" : "📷 Capture Cancelled Cheque / Passbook"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.sectionTitle}>5. Emergency Contact</Text>
            <FormInput
              label="Emergency Contact Name"
              required
              placeholder="Family member / relative name"
              value={reg.emergency_contact_name}
              onChangeText={(v) => setReg({ ...reg, emergency_contact_name: v })}
            />
            <FormInput
              label="Emergency Contact Mobile"
              required
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={reg.emergency_contact_phone}
              onChangeText={(v) => setReg({ ...reg, emergency_contact_phone: v.replace(/\D/g, "") })}
            />

            <Text style={styles.note}>
              Note: Account activates only after Super Admin verifies your KYC documents.
            </Text>

            <TouchableOpacity
              style={[styles.primaryBtn, loading && { opacity: 0.7 }]}
              disabled={loading}
              onPress={handleRegister}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Submit Registration for KYC</Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <CameraCaptureModal
        visible={Boolean(cameraTarget)}
        title={
          cameraTarget === "profile"
            ? "Capture Profile Selfie"
            : cameraTarget === "aadhaar"
            ? "Capture Aadhaar Card"
            : cameraTarget === "pan"
            ? "Capture PAN Card"
            : "Capture Cancelled Cheque"
        }
        subtitle={
          cameraTarget === "profile"
            ? "Face the camera in good lighting (used for job face verification)"
            : "Place document inside frame clearly"
        }
        facing={cameraTarget === "profile" ? "front" : "back"}
        onCapture={handlePhotoCaptured}
        onClose={() => setCameraTarget(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0F172A" },
  scroll: { flex: 1 },
  content: { padding: 18, paddingTop: 50, paddingBottom: 48 },
  brandBox: { marginBottom: 20 },
  brandBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#312E81",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  brandBadgeText: { color: "#C7D2FE", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  brandTitle: { fontSize: 28, fontWeight: "900", color: "#FFFFFF", letterSpacing: 0.3 },
  brandSub: { fontSize: 13, color: "#94A3B8", marginTop: 4 },
  switchRow: {
    flexDirection: "row",
    backgroundColor: "#1E293B",
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
  },
  switchBtn: { flex: 1, paddingVertical: 11, borderRadius: 11, alignItems: "center" },
  switchBtnActive: { backgroundColor: "#4F46E5" },
  switchText: { color: "#94A3B8", fontWeight: "700", fontSize: 13 },
  switchTextActive: { color: "#FFFFFF" },
  errorBanner: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: { color: "#B91C1C", fontSize: 13, fontWeight: "700" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 18 },
  cardHeading: { fontSize: 17, fontWeight: "800", color: "#0F172A", marginBottom: 14 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#312E81",
    marginTop: 14,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
    paddingBottom: 6,
  },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: "#1E293B", marginBottom: 8 },
  otpLinksRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: -4,
  },
  linkText: { color: "#4F46E5", fontWeight: "700", fontSize: 13 },
  uploadRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  thumb: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: "#4F46E5" },
  uploadBtn: {
    flex: 1,
    backgroundColor: "#EEF2FF",
    borderWidth: 1.5,
    borderColor: "#818CF8",
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  uploadBtnText: { color: "#3730A3", fontWeight: "800", fontSize: 13 },
  docBtn: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  docBtnText: { color: "#334155", fontWeight: "700", fontSize: 12, textAlign: "center" },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipSelected: { backgroundColor: "#EEF2FF", borderColor: "#4F46E5" },
  chipText: { fontSize: 12, fontWeight: "700", color: "#475569" },
  chipTextSelected: { color: "#3730A3" },
  note: { fontSize: 12, color: "#64748B", marginBottom: 12, lineHeight: 17 },
  primaryBtn: {
    backgroundColor: "#4F46E5",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
});
