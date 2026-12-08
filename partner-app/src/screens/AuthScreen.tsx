import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { apiRequest, setPartnerToken } from "../api/client";

export default function AuthScreen({ onAuthenticated }: { onAuthenticated: (partner: any) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);

  // Login state
  const [mobile, setMobile] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  // 10-field Partner Registration + KYC state
  const [reg, setReg] = useState({
    full_name: "",
    mobile: "",
    profile_photo_url: "",
    address: "",
    city: "Noida",
    service_area: "",
    experience_years: "",
    service_category_ids: "1",
    aadhaar_number: "",
    pan_number: "",
    bank_account_holder: "",
    bank_name: "",
    bank_branch: "",
    bank_account_number: "",
    bank_ifsc: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  });

  const handleSendOtp = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/partner/auth/send-otp", {
        method: "POST",
        auth: false,
        body: { mobile },
      });
      setOtpSent(true);
      if (res.dev_otp) setDevOtpHint(res.dev_otp);
      Alert.alert("OTP Sent", "Enter the OTP sent to your registered mobile number.");
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    try {
      const res = await apiRequest("/partner/auth/verify-otp", {
        method: "POST",
        auth: false,
        body: { mobile, otp },
      });
      await setPartnerToken(res.token);
      onAuthenticated(res.partner);
    } catch (e: any) {
      Alert.alert("Verification Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setLoading(true);
    try {
      const catIds = reg.service_category_ids
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0);

      const docs = [];
      if (reg.aadhaar_number) {
        docs.push({
          doc_type: "AADHAAR_FRONT",
          doc_number: reg.aadhaar_number,
          file_url: `https://omaa.in/kyc/aadhaar-${reg.mobile}.jpg`,
        });
      }
      if (reg.pan_number) {
        docs.push({
          doc_type: "PAN",
          doc_number: reg.pan_number,
          file_url: `https://omaa.in/kyc/pan-${reg.mobile}.jpg`,
        });
      }

      const res = await apiRequest("/partner/auth/register", {
        method: "POST",
        auth: false,
        body: {
          ...reg,
          profile_photo_url: reg.profile_photo_url || `https://omaa.in/kyc/profile-${reg.mobile}.jpg`,
          service_category_ids: catIds,
          documents: docs,
        },
      });
      await setPartnerToken(res.token);
      Alert.alert("Registration Submitted", res.message);
      onAuthenticated(res.partner);
    } catch (e: any) {
      Alert.alert("Registration Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.brandBox}>
        <Text style={styles.brandTitle}>OMAA PARTNER 2.0</Text>
        <Text style={styles.brandSub}>Urban-Grade Service Partner Ecosystem</Text>
      </View>

      <View style={styles.switchRow}>
        <TouchableOpacity
          style={[styles.switchBtn, mode === "login" && styles.switchBtnActive]}
          onPress={() => setMode("login")}
        >
          <Text style={[styles.switchText, mode === "login" && styles.switchTextActive]}>Partner Login</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.switchBtn, mode === "register" && styles.switchBtnActive]}
          onPress={() => setMode("register")}
        >
          <Text style={[styles.switchText, mode === "register" && styles.switchTextActive]}>New Partner KYC</Text>
        </TouchableOpacity>
      </View>

      {mode === "login" ? (
        <View style={styles.card}>
          <Text style={styles.label}>Registered Mobile Number</Text>
          <TextInput
            style={styles.input}
            keyboardType="phone-pad"
            maxLength={10}
            placeholder="10-digit mobile number"
            value={mobile}
            onChangeText={setMobile}
          />
          {otpSent && (
            <>
              <Text style={styles.label}>Enter OTP {devOtpHint ? `(Test OTP: ${devOtpHint})` : ""}</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="6-digit OTP"
                value={otp}
                onChangeText={setOtp}
              />
            </>
          )}
          <TouchableOpacity
            style={styles.primaryBtn}
            disabled={loading}
            onPress={otpSent ? handleVerifyOtp : handleSendOtp}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryBtnText}>{otpSent ? "Verify & Login" : "Send Login OTP"}</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Personal & Service Details</Text>
          <TextInput style={styles.input} placeholder="Full Name *" value={reg.full_name} onChangeText={(v) => setReg({ ...reg, full_name: v })} />
          <TextInput style={styles.input} placeholder="10-Digit Mobile *" keyboardType="phone-pad" maxLength={10} value={reg.mobile} onChangeText={(v) => setReg({ ...reg, mobile: v })} />
          <TextInput style={styles.input} placeholder="Profile Photo URL (For Face Matching)" value={reg.profile_photo_url} onChangeText={(v) => setReg({ ...reg, profile_photo_url: v })} />
          <TextInput style={styles.input} placeholder="Complete Address *" value={reg.address} onChangeText={(v) => setReg({ ...reg, address: v })} />
          <TextInput style={styles.input} placeholder="Service Area (e.g. Noida Sector 62)" value={reg.service_area} onChangeText={(v) => setReg({ ...reg, service_area: v })} />
          <TextInput style={styles.input} placeholder="Service Experience (e.g. 5 Years)" value={reg.experience_years} onChangeText={(v) => setReg({ ...reg, experience_years: v })} />
          <TextInput style={styles.input} placeholder="Service Category IDs (comma separated, e.g. 1,2)" value={reg.service_category_ids} onChangeText={(v) => setReg({ ...reg, service_category_ids: v })} />

          <Text style={styles.sectionTitle}>2. Identity Documents (KYC)</Text>
          <TextInput style={styles.input} placeholder="Aadhaar Number" value={reg.aadhaar_number} onChangeText={(v) => setReg({ ...reg, aadhaar_number: v })} />
          <TextInput style={styles.input} placeholder="PAN Card Number" value={reg.pan_number} onChangeText={(v) => setReg({ ...reg, pan_number: v })} />

          <Text style={styles.sectionTitle}>3. Bank Details</Text>
          <TextInput style={styles.input} placeholder="Account Holder Name" value={reg.bank_account_holder} onChangeText={(v) => setReg({ ...reg, bank_account_holder: v })} />
          <TextInput style={styles.input} placeholder="Bank Name" value={reg.bank_name} onChangeText={(v) => setReg({ ...reg, bank_name: v })} />
          <TextInput style={styles.input} placeholder="Account Number" value={reg.bank_account_number} onChangeText={(v) => setReg({ ...reg, bank_account_number: v })} />
          <TextInput style={styles.input} placeholder="IFSC Code" value={reg.bank_ifsc} onChangeText={(v) => setReg({ ...reg, bank_ifsc: v })} />

          <Text style={styles.sectionTitle}>4. Emergency Contact</Text>
          <TextInput style={styles.input} placeholder="Emergency Contact Name" value={reg.emergency_contact_name} onChangeText={(v) => setReg({ ...reg, emergency_contact_name: v })} />
          <TextInput style={styles.input} placeholder="Emergency Contact Mobile" keyboardType="phone-pad" value={reg.emergency_contact_phone} onChangeText={(v) => setReg({ ...reg, emergency_contact_phone: v })} />

          <Text style={styles.note}>Account activates only after Super Admin KYC verification.</Text>
          <TouchableOpacity style={styles.primaryBtn} disabled={loading} onPress={handleRegister}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryBtnText}>Submit Partner Registration</Text>}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F172A" },
  content: { padding: 20, paddingTop: 56, paddingBottom: 40 },
  brandBox: { marginBottom: 24 },
  brandTitle: { fontSize: 26, fontWeight: "800", color: "#FFFFFF", letterSpacing: 0.5 },
  brandSub: { fontSize: 13, color: "#94A3B8", marginTop: 4 },
  switchRow: { flexDirection: "row", backgroundColor: "#1E293B", borderRadius: 12, padding: 4, marginBottom: 16 },
  switchBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  switchBtnActive: { backgroundColor: "#4F46E5" },
  switchText: { color: "#94A3B8", fontWeight: "700", fontSize: 13 },
  switchTextActive: { color: "#FFFFFF" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 18 },
  sectionTitle: { fontSize: 13, fontWeight: "800", color: "#0F172A", marginTop: 12, marginBottom: 8 },
  label: { fontSize: 12, fontWeight: "700", color: "#334155", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    marginBottom: 10,
    color: "#0F172A",
  },
  primaryBtn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  primaryBtnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
  note: { fontSize: 12, color: "#64748B", marginBottom: 8 },
});
