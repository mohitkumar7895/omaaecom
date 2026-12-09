import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest, setPartnerToken } from "../api/client";
import FormInput from "../components/FormInput";
import CameraCaptureModal from "../components/CameraCaptureModal";
import { OMAA_THEME } from "../theme";

const FALLBACK_CATEGORIES = [
  { id: 1, title: "AC Repair & Service" },
  { id: 2, title: "RO Water Purifier" },
  { id: 3, title: "Washing Machine" },
  { id: 4, title: "Refrigerator" },
  { id: 5, title: "Microwave & Chimney" },
];

const EXPERIENCE_OPTIONS = ["1-2 Years", "3-5 Years", "5-10 Years", "10+ Years"];

export default function AuthScreen({ onAuthenticated }: { onAuthenticated: (partner: any) => void }) {
  const [step, setStep] = useState<"welcome" | "login" | "register">("welcome");
  const [loginMethod, setLoginMethod] = useState<"mobile" | "email">("mobile");
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Password Login state (NO OTP!)
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Registration Categories & Camera
  const [categories, setCategories] = useState<any[]>(FALLBACK_CATEGORIES);
  const [selectedCatIds, setSelectedCatIds] = useState<number[]>([1]);
  const [cameraTarget, setCameraTarget] = useState<null | "profile" | "aadhaar" | "pan" | "cheque">(null);
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [reg, setReg] = useState({
    full_name: "",
    mobile: "",
    email: "",
    password: "",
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

  const toggleCategory = (catId: number) => {
    setSelectedCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handlePasswordLogin = async () => {
    setErrorBanner(null);
    if (loginMethod === "mobile") {
      const clean = mobile.replace(/\D/g, "");
      if (clean.length !== 10) {
        return setErrorBanner("Please enter a valid 10-digit mobile number.");
      }
    } else if (!email.trim().includes("@")) {
      return setErrorBanner("Please enter a valid email address.");
    }
    if (!password || password.length < 4) {
      return setErrorBanner("Please enter your password.");
    }

    setLoading(true);
    try {
      const res = await apiRequest("/partner/auth/login", {
        method: "POST",
        auth: false,
        body:
          loginMethod === "mobile"
            ? { mobile: mobile.replace(/\D/g, ""), password }
            : { email: email.trim().toLowerCase(), password },
      });
      await setPartnerToken(res.token);
      onAuthenticated(res.partner);
    } catch (e: any) {
      setErrorBanner(e.message || "Incorrect credentials or unable to connect.");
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
    if (!reg.password || reg.password.length < 6) {
      return setErrorBanner("Please create a password of at least 6 characters.");
    }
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

  // SCREEN 1: WELCOME / ONBOARDING (Matches uploaded Image 1 Screen 1)
  if (step === "welcome") {
    return (
      <View style={styles.welcomeRoot}>
        <View style={styles.topWaveAccent} />
        <ScrollView contentContainerStyle={styles.welcomeContent} showsVerticalScrollIndicator={false}>
          <View style={styles.brandHeader}>
            <Image source={require("../../assets/logoomaa.webp")} style={styles.logo} resizeMode="contain" />
            <View style={styles.partnerPill}>
              <Text style={styles.partnerPillText}>Partner App</Text>
            </View>
          </View>

          <Text style={styles.welcomeTitle}>Become a Service{"\n"}Partner with OMAA</Text>
          <Text style={styles.welcomeSub}>Join Delhi NCR&apos;s trusted home appliance service network</Text>

          <View style={styles.benefitsWrap}>
            {[
              { icon: "calendar-outline" as const, title: "Receive Instant Service Leads", sub: "Automatic nearby bookings directly on phone" },
              { icon: "cash-outline" as const, title: "Track Your Earnings & Wallet", sub: "Transparent rate card, invoices & ledger" },
              { icon: "shield-checkmark-outline" as const, title: "Secure & Trusted Platform", sub: "Verified customers & guaranteed warranty support" },
            ].map((b, idx) => (
              <View key={idx} style={styles.benefitCard}>
                <View style={styles.benefitIconBox}>
                  <Ionicons name={b.icon} size={20} color={OMAA_THEME.brandBlue} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.benefitTitle}>{b.title}</Text>
                  <Text style={styles.benefitSub}>{b.sub}</Text>
                </View>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.primaryGradBtn}
            onPress={() => { setErrorBanner(null); setStep("register"); }}
          >
            <Ionicons name="person-add-outline" size={18} color={OMAA_THEME.white} />
            <Text style={styles.primaryBtnText}>New Partner Registration</Text>
            <Ionicons name="arrow-forward" size={18} color={OMAA_THEME.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => { setErrorBanner(null); setStep("login"); }}
          >
            <Ionicons name="log-in-outline" size={18} color={OMAA_THEME.brandBlue} />
            <Text style={styles.outlineBtnText}>Partner Login</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.topWaveSmall} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Back + OMAA Logo Header */}
        <View style={styles.navHeader}>
          <TouchableOpacity style={styles.backIconBtn} onPress={() => { setStep("welcome"); setErrorBanner(null); }}>
            <Ionicons name="arrow-back" size={22} color={OMAA_THEME.textPrimary} />
          </TouchableOpacity>
          <View style={styles.navLogoCenter}>
            <Image source={require("../../assets/logoomaa.webp")} style={styles.logoSmall} resizeMode="contain" />
            <View style={styles.partnerPillSmall}>
              <Text style={styles.partnerPillSmallText}>Partner App</Text>
            </View>
          </View>
          <View style={{ width: 38 }} />
        </View>

        {errorBanner ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={OMAA_THEME.rose} />
            <Text style={styles.errorBannerText}>{errorBanner}</Text>
          </View>
        ) : null}

        {/* SCREEN 2: MOBILE / EMAIL + PASSWORD LOGIN (NO OTP!) */}
        {step === "login" ? (
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Partner Login</Text>
            <Text style={styles.cardSub}>Sign in to your OMAA Partner account</Text>

            {/* Mobile | Email Segmented Toggle */}
            <View style={styles.methodToggle}>
              <TouchableOpacity
                style={[styles.methodBtn, loginMethod === "mobile" && styles.methodBtnActive]}
                onPress={() => { setLoginMethod("mobile"); setErrorBanner(null); }}
              >
                <Ionicons
                  name="call-outline"
                  size={15}
                  color={loginMethod === "mobile" ? OMAA_THEME.white : OMAA_THEME.textSecondary}
                />
                <Text style={[styles.methodText, loginMethod === "mobile" && styles.methodTextActive]}>
                  Mobile
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.methodBtn, loginMethod === "email" && styles.methodBtnActive]}
                onPress={() => { setLoginMethod("email"); setErrorBanner(null); }}
              >
                <Ionicons
                  name="mail-outline"
                  size={15}
                  color={loginMethod === "email" ? OMAA_THEME.white : OMAA_THEME.textSecondary}
                />
                <Text style={[styles.methodText, loginMethod === "email" && styles.methodTextActive]}>
                  Email
                </Text>
              </TouchableOpacity>
            </View>

            {loginMethod === "mobile" ? (
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>Mobile Number</Text>
                <View style={styles.phoneInputBox}>
                  <View style={styles.countryPrefix}>
                    <Text style={styles.flagText}>🇮🇳 +91</Text>
                  </View>
                  <TextInput
                    style={styles.phoneTextInput}
                    keyboardType="phone-pad"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    placeholderTextColor={OMAA_THEME.textMuted}
                    value={mobile}
                    onChangeText={(v) => setMobile(v.replace(/\D/g, ""))}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.inputGroup}>
                <Text style={styles.fieldLabel}>Email Address</Text>
                <View style={styles.iconInputBox}>
                  <Ionicons name="at-outline" size={18} color={OMAA_THEME.textMuted} />
                  <TextInput
                    style={styles.iconTextInput}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    placeholder="Enter partner email"
                    placeholderTextColor={OMAA_THEME.textMuted}
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>
              </View>
            )}

            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View style={styles.iconInputBox}>
                <Ionicons name="lock-closed-outline" size={18} color={OMAA_THEME.textMuted} />
                <TextInput
                  style={styles.iconTextInput}
                  secureTextEntry={!showPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={OMAA_THEME.textMuted}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword((s) => !s)}>
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={OMAA_THEME.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.rememberRow}>
              <TouchableOpacity
                style={styles.checkWrap}
                onPress={() => setRememberMe((r) => !r)}
              >
                <Ionicons
                  name={rememberMe ? "checkbox" : "square-outline"}
                  size={18}
                  color={rememberMe ? OMAA_THEME.brandBlue : OMAA_THEME.textMuted}
                />
                <Text style={styles.rememberText}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() =>
                  Alert.alert(
                    "Forgot Password",
                    "Please contact OMAA Super Admin Support to reset your partner password."
                  )
                }
              >
                <Text style={styles.forgotText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryGradBtn, loading && { opacity: 0.7 }]}
              disabled={loading}
              onPress={handlePasswordLogin}
            >
              {loading ? (
                <ActivityIndicator color={OMAA_THEME.white} />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Login</Text>
                  <Ionicons name="arrow-forward" size={18} color={OMAA_THEME.white} />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.bottomSwitchRow}>
              <Text style={styles.bottomSwitchLabel}>Don&apos;t have a partner account? </Text>
              <TouchableOpacity onPress={() => { setStep("register"); setErrorBanner(null); }}>
                <Text style={styles.bottomSwitchLink}>Register</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          /* SCREEN 3: NEW PARTNER KYC REGISTRATION + PASSWORD */
          <View style={styles.card}>
            <Text style={styles.cardHeading}>Partner Registration</Text>
            <Text style={styles.cardSub}>Complete KYC details & create your login password</Text>

            <Text style={styles.sectionTitle}>1. Account & Basic Profile</Text>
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
            <FormInput
              label="Email Address (Optional)"
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="partner@email.com"
              value={reg.email}
              onChangeText={(v) => setReg({ ...reg, email: v })}
            />

            <View style={styles.inputGroup}>
              <Text style={styles.fieldLabel}>Create Login Password *</Text>
              <View style={styles.iconInputBox}>
                <Ionicons name="lock-closed-outline" size={18} color={OMAA_THEME.textMuted} />
                <TextInput
                  style={styles.iconTextInput}
                  secureTextEntry={!showRegPassword}
                  placeholder="Minimum 6 characters"
                  placeholderTextColor={OMAA_THEME.textMuted}
                  value={reg.password}
                  onChangeText={(v) => setReg({ ...reg, password: v })}
                />
                <TouchableOpacity onPress={() => setShowRegPassword((s) => !s)}>
                  <Ionicons
                    name={showRegPassword ? "eye-off-outline" : "eye-outline"}
                    size={20}
                    color={OMAA_THEME.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.fieldLabel}>Live Profile Photo (For Face Verification)</Text>
            <View style={styles.uploadRow}>
              {reg.profile_photo_url ? (
                <Image source={{ uri: reg.profile_photo_url }} style={styles.thumb} />
              ) : null}
              <TouchableOpacity style={styles.uploadBtn} onPress={() => setCameraTarget("profile")}>
                <Ionicons name="camera" size={18} color={OMAA_THEME.brandBlue} />
                <Text style={styles.uploadBtnText}>
                  {reg.profile_photo_url ? "Retake Profile Selfie" : "Capture Profile Selfie"}
                </Text>
              </TouchableOpacity>
            </View>

            <FormInput
              label="Complete Address"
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
              label="Service Area / Zones"
              required
              placeholder="e.g. Noida Sector 62, Indirapuram"
              value={reg.service_area}
              onChangeText={(v) => setReg({ ...reg, service_area: v })}
            />

            <Text style={styles.sectionTitle}>2. Service Categories & Experience</Text>
            <Text style={styles.fieldLabel}>Select Service Categories *</Text>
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
              <Ionicons name="document-attach-outline" size={16} color={OMAA_THEME.brandBlue} />
              <Text style={styles.docBtnText}>
                {reg.aadhaar_photo_url ? "Aadhaar Photo Captured (Retake)" : "Capture Aadhaar Card Photo"}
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
              <Ionicons name="card-outline" size={16} color={OMAA_THEME.brandBlue} />
              <Text style={styles.docBtnText}>
                {reg.pan_photo_url ? "PAN Card Captured (Retake)" : "Capture PAN Card Photo"}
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
              <Ionicons name="receipt-outline" size={16} color={OMAA_THEME.brandBlue} />
              <Text style={styles.docBtnText}>
                {reg.cancelled_cheque_url ? "Cancelled Cheque Captured" : "Capture Cancelled Cheque / Passbook"}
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
              Account activates only after OMAA Super Admin verifies your KYC documents.
            </Text>

            <TouchableOpacity
              style={[styles.primaryGradBtn, loading && { opacity: 0.7 }]}
              disabled={loading}
              onPress={handleRegister}
            >
              {loading ? (
                <ActivityIndicator color={OMAA_THEME.white} />
              ) : (
                <>
                  <Text style={styles.primaryBtnText}>Submit & Register</Text>
                  <Ionicons name="arrow-forward" size={18} color={OMAA_THEME.white} />
                </>
              )}
            </TouchableOpacity>

            <View style={styles.bottomSwitchRow}>
              <Text style={styles.bottomSwitchLabel}>Already registered? </Text>
              <TouchableOpacity onPress={() => { setStep("login"); setErrorBanner(null); }}>
                <Text style={styles.bottomSwitchLink}>Login</Text>
              </TouchableOpacity>
            </View>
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
            ? "Face the camera in good lighting"
            : "Place document clearly inside frame"
        }
        facing={cameraTarget === "profile" ? "front" : "back"}
        onCapture={handlePhotoCaptured}
        onClose={() => setCameraTarget(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  welcomeRoot: { flex: 1, backgroundColor: OMAA_THEME.white },
  topWaveAccent: {
    position: "absolute",
    top: -60,
    right: -60,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: OMAA_THEME.softBlueBg,
  },
  topWaveSmall: {
    position: "absolute",
    top: -90,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: OMAA_THEME.softBlueBg,
  },
  welcomeContent: { padding: 22, paddingTop: 62, paddingBottom: 40 },
  brandHeader: { alignItems: "center", marginBottom: 22 },
  logo: { width: 185, height: 68 },
  partnerPill: {
    backgroundColor: OMAA_THEME.softBlueBg,
    borderColor: OMAA_THEME.softBlueBorder,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
    marginTop: 6,
  },
  partnerPillText: { fontSize: 12, fontWeight: "800", color: OMAA_THEME.brandBlue },
  welcomeTitle: {
    fontSize: 27,
    fontWeight: "900",
    color: OMAA_THEME.textPrimary,
    textAlign: "center",
    lineHeight: 34,
  },
  welcomeSub: {
    fontSize: 13,
    color: OMAA_THEME.textSecondary,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 22,
  },
  benefitsWrap: { gap: 10, marginBottom: 26 },
  benefitCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: OMAA_THEME.canvas,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  benefitIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: OMAA_THEME.softBlueBg,
    justifyContent: "center",
    alignItems: "center",
  },
  benefitTitle: { fontSize: 14, fontWeight: "800", color: OMAA_THEME.textPrimary },
  benefitSub: { fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 2 },
  primaryGradBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: OMAA_THEME.brandBlue,
    borderRadius: 14,
    paddingVertical: 15,
    shadowColor: OMAA_THEME.brandBlue,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 3,
  },
  primaryBtnText: { color: OMAA_THEME.white, fontWeight: "800", fontSize: 15 },
  outlineBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: OMAA_THEME.white,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.brandBlue,
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 12,
  },
  outlineBtnText: { color: OMAA_THEME.brandBlue, fontWeight: "800", fontSize: 15 },
  root: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  scroll: { flex: 1 },
  content: { padding: 18, paddingTop: 44, paddingBottom: 48 },
  navHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  backIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: OMAA_THEME.white,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
    justifyContent: "center",
    alignItems: "center",
  },
  navLogoCenter: { alignItems: "center" },
  logoSmall: { width: 135, height: 46 },
  partnerPillSmall: {
    backgroundColor: OMAA_THEME.softBlueBg,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 2,
  },
  partnerPillSmallText: { fontSize: 10, fontWeight: "800", color: OMAA_THEME.brandBlue },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: OMAA_THEME.roseBg,
    borderColor: OMAA_THEME.roseBorder,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: { color: OMAA_THEME.rose, fontSize: 13, fontWeight: "700", flex: 1 },
  card: {
    backgroundColor: OMAA_THEME.white,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: OMAA_THEME.border,
  },
  cardHeading: { fontSize: 22, fontWeight: "900", color: OMAA_THEME.textPrimary },
  cardSub: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 4, marginBottom: 16 },
  methodToggle: {
    flexDirection: "row",
    backgroundColor: OMAA_THEME.surfaceMuted,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  methodBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  methodBtnActive: { backgroundColor: OMAA_THEME.brandBlue },
  methodText: { fontSize: 13, fontWeight: "700", color: OMAA_THEME.textSecondary },
  methodTextActive: { color: OMAA_THEME.white },
  inputGroup: { marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.textPrimary, marginBottom: 6 },
  phoneInputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: OMAA_THEME.canvas,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.border,
    borderRadius: 12,
    overflow: "hidden",
    minHeight: 48,
  },
  countryPrefix: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRightWidth: 1,
    borderColor: OMAA_THEME.border,
    backgroundColor: OMAA_THEME.white,
  },
  flagText: { fontSize: 14, fontWeight: "700", color: OMAA_THEME.textPrimary },
  phoneTextInput: {
    flex: 1,
    paddingHorizontal: 12,
    fontSize: 15,
    fontWeight: "600",
    color: OMAA_THEME.textPrimary,
  },
  iconInputBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: OMAA_THEME.canvas,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  iconTextInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: OMAA_THEME.textPrimary,
    paddingVertical: 10,
  },
  rememberRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  checkWrap: { flexDirection: "row", alignItems: "center", gap: 6 },
  rememberText: { fontSize: 12, fontWeight: "600", color: OMAA_THEME.textSecondary },
  forgotText: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.brandBlue },
  bottomSwitchRow: { flexDirection: "row", justifyContent: "center", marginTop: 18 },
  bottomSwitchLabel: { fontSize: 13, color: OMAA_THEME.textSecondary },
  bottomSwitchLink: { fontSize: 13, fontWeight: "800", color: OMAA_THEME.brandBlue },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: OMAA_THEME.brandBlue,
    marginTop: 14,
    marginBottom: 10,
    borderBottomWidth: 1,
    borderColor: OMAA_THEME.border,
    paddingBottom: 6,
  },
  uploadRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  thumb: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: OMAA_THEME.softGreen },
  uploadBtn: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
    backgroundColor: OMAA_THEME.softBlueBg,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.softBlueBorder,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  uploadBtnText: { color: OMAA_THEME.brandBlue, fontWeight: "800", fontSize: 13 },
  docBtn: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: OMAA_THEME.softBlueBg,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.softBlueBorder,
    borderStyle: "dashed",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  docBtnText: { color: OMAA_THEME.brandBlue, fontWeight: "700", fontSize: 12 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  chip: {
    backgroundColor: OMAA_THEME.surfaceMuted,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipSelected: { backgroundColor: OMAA_THEME.softGreenBg, borderColor: OMAA_THEME.softGreen },
  chipText: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.textSecondary },
  chipTextSelected: { color: OMAA_THEME.softGreenDark },
  note: { fontSize: 12, color: OMAA_THEME.textSecondary, marginBottom: 12, lineHeight: 17 },
});
