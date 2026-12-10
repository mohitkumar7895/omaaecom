import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  Image,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest, getCachedJson, setCachedJson } from "../api/client";
import FormInput from "../components/FormInput";
import CameraCaptureModal from "../components/CameraCaptureModal";
import { OMAA_THEME } from "../theme";

const JOB_STEPS = [
  { key: "ARRIVED", label: "Arrive" },
  { key: "SELFIE_VERIFIED", label: "Selfie" },
  { key: "OTP_VERIFIED", label: "OTP" },
  { key: "DIAGNOSIS_DONE", label: "Diag" },
  { key: "ESTIMATE_APPROVED", label: "Est." },
  { key: "WORK_COMPLETED", label: "Work" },
  { key: "CLOSED", label: "QR" },
];

const STEP_RANK: Record<string, number> = {
  ACCEPTED: 0,
  ON_THE_WAY: 0,
  ARRIVED: 1,
  SELFIE_VERIFIED: 2,
  OTP_VERIFIED: 3,
  DIAGNOSIS_DONE: 4,
  ESTIMATE_SUBMITTED: 4,
  ESTIMATE_APPROVED: 5,
  WORK_IN_PROGRESS: 5,
  WORK_COMPLETED: 6,
  PAYMENT_RECORDED: 6,
  CLOSED: 7,
};

export default function JobsScreen() {
  const [tab, setTab] = useState<"pending" | "completed" | "cancelled" | "my">("pending");
  const [jobs, setJobs] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [detail, setDetail] = useState<any>(null);

  const [camTarget, setCamTarget] = useState<null | "selfie" | "before" | "after" | "payment">(null);
  const [beforePhotos, setBeforePhotos] = useState<string[]>([]);
  const [afterPhotos, setAfterPhotos] = useState<string[]>([]);
  const [paymentProofUrl, setPaymentProofUrl] = useState<string | null>(null);

  const [otpInput, setOtpInput] = useState("");
  const [diagnosisNotes, setDiagnosisNotes] = useState("");
  const [serviceDetails, setServiceDetails] = useState("");
  const [workNotes, setWorkNotes] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI" | "BANK_TRANSFER">("UPI");
  const [txnRef, setTxnRef] = useState("");
  const [feedback, setFeedback] = useState("");

  const [rateCard, setRateCard] = useState<any>(null);
  const [rcTab, setRcTab] = useState<"parts" | "services">("parts");
  const [rcSearch, setRcSearch] = useState("");
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [additionalCharges, setAdditionalCharges] = useState("0");
  const [additionalNote, setAdditionalNote] = useState("");

  const loadJobs = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await apiRequest(`/partner/jobs?tab=${tab}`);
      setJobs(res.jobs || []);
      setCachedJson(`jobs_${tab}`, res.jobs || []);
    } finally {
      if (!silent) setRefreshing(false);
    }
  };

  const loadDetail = async (bookingId: number) => {
    const cachedRc = await getCachedJson("rate_card");
    if (cachedRc && !rateCard) setRateCard(cachedRc);

    const res = await apiRequest(`/partner/jobs/${bookingId}`);
    setDetail(res);
    setSelectedJobId(bookingId);
    if (res?.diagnosis?.diagnosis_notes) setDiagnosisNotes(res.diagnosis.diagnosis_notes);
    if (res?.diagnosis?.service_details) setServiceDetails(res.diagnosis.service_details);
    if (res?.diagnosis?.work_notes) setWorkNotes(res.diagnosis.work_notes);
    if (!rateCard && !cachedRc) {
      const rc = await apiRequest("/partner/rate-card").catch(() => null);
      if (rc?.success) {
        setRateCard(rc);
        setCachedJson("rate_card", rc);
      }
    }
  };

  useEffect(() => {
    getCachedJson(`jobs_${tab}`).then((cached) => {
      if (cached) {
        setJobs(cached);
        loadJobs(true);
      } else {
        loadJobs(false);
      }
    });
  }, [tab]);

  const openMapsNavigation = (lat: number | null, lng: number | null, address: string) => {
    const url =
      lat && lng
        ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    Linking.openURL(url);
  };

  const handleCameraCaptured = async (dataUri: string) => {
    const target = camTarget;
    setCamTarget(null);

    if (target === "before") return setBeforePhotos((prev) => [...prev, dataUri]);
    if (target === "after") return setAfterPhotos((prev) => [...prev, dataUri]);
    if (target === "payment") return setPaymentProofUrl(dataUri);

    if (target === "selfie" && selectedJobId) {
      try {
        const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
        if (locStatus !== "granted") {
          Alert.alert("GPS Permission Required", "Enable GPS to verify arrival at customer location.");
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        const res = await apiRequest(`/partner/jobs/${selectedJobId}/verify-selfie`, {
          method: "POST",
          body: {
            selfie_image: dataUri,
            capture_source: "LIVE_CAMERA",
            captured_lat: loc.coords.latitude,
            captured_lng: loc.coords.longitude,
            liveness_challenge_passed: true,
          },
        });
        Alert.alert("Selfie & GPS Verified", res.message);
        loadDetail(selectedJobId);
      } catch (e: any) {
        Alert.alert("Selfie Verification Failed", e.message);
      }
    }
  };

  const handleRequestOtp = async () => {
    if (!selectedJobId) return;
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/request-otp`, { method: "POST" });
      Alert.alert("OTP Requested", res.message);
    } catch (e: any) {
      Alert.alert("Blocked", e.message);
    }
  };

  const handleVerifyOtp = async () => {
    if (!selectedJobId) return;
    if (otpInput.trim().length < 4) {
      Alert.alert("Invalid OTP", "Enter the 6-digit OTP provided by OMAA Admin.");
      return;
    }
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/verify-otp`, {
        method: "POST",
        body: { otp: otpInput.trim() },
      });
      Alert.alert("Job Opened!", res.message);
      setOtpInput("");
      loadDetail(selectedJobId);
    } catch (e: any) {
      Alert.alert("OTP Error", e.message);
    }
  };

  const handleSaveDiagnosis = async () => {
    if (!selectedJobId || !diagnosisNotes.trim()) {
      Alert.alert("Required", "Please enter diagnosis notes.");
      return;
    }
    try {
      await apiRequest(`/partner/jobs/${selectedJobId}/diagnosis`, {
        method: "POST",
        body: {
          diagnosis_notes: diagnosisNotes.trim(),
          service_details: serviceDetails.trim() || undefined,
          work_notes: workNotes.trim() || undefined,
          media: beforePhotos.map((uri) => ({
            media_type: "BEFORE_PHOTO",
            file_url: uri,
            caption: "Before service condition",
          })),
        },
      });
      setBeforePhotos([]);
      Alert.alert("Saved", "Diagnosis and before-service photos saved.");
      loadDetail(selectedJobId);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const adjustItemQty = (item: any, source: "RATE_CARD" | "SERVICE", delta: number) => {
    const key = source === "RATE_CARD" ? `rc_${item.rate_card_id}` : `svc_${item.service_id}`;
    setSelectedItems((prev) => {
      const existing = prev.find((x) => x.key === key);
      if (!existing && delta > 0) {
        return [
          ...prev,
          {
            key,
            item_source: source,
            rate_card_id: source === "RATE_CARD" ? item.rate_card_id : undefined,
            service_id: source === "SERVICE" ? item.service_id : undefined,
            name: item.name,
            unit_price: Number(item.price || 0),
            labour_charge: Number(item.labour_charges || 0),
            quantity: 1,
          },
        ];
      }
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) return prev.filter((x) => x.key !== key);
      return prev.map((x) => (x.key === key ? { ...x, quantity: nextQty } : x));
    });
  };

  const estimateSubtotal =
    selectedItems.reduce((sum, i) => sum + (i.unit_price + i.labour_charge) * i.quantity, 0) +
    Math.max(0, Number(additionalCharges || 0));

  const handleSubmitEstimate = async () => {
    if (!selectedJobId || selectedItems.length === 0) {
      Alert.alert("Select Items", "Add at least one item from the Central Rate Card.");
      return;
    }
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/estimate`, {
        method: "POST",
        body: {
          items: selectedItems.map((i) => ({
            item_source: i.item_source,
            rate_card_id: i.rate_card_id,
            service_id: i.service_id,
            quantity: i.quantity,
          })),
          additional_charges: Math.max(0, Number(additionalCharges || 0)),
          additional_charges_note: additionalNote.trim() || undefined,
        },
      });
      Alert.alert("Estimate Sent to Admin", res.message);
      setSelectedItems([]);
      loadDetail(selectedJobId);
    } catch (e: any) {
      Alert.alert("Estimate Error", e.message);
    }
  };

  const handleStartWork = async () => {
    if (!selectedJobId) return;
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/start-work`, { method: "POST" });
      Alert.alert("Work Started", res.message);
      loadDetail(selectedJobId);
    } catch (e: any) {
      Alert.alert("Blocked", e.message);
    }
  };

  const handleCompleteWork = async () => {
    if (!selectedJobId) return;
    if (afterPhotos.length === 0) {
      Alert.alert("After Photo Required", "Capture at least 1 after-service photo before completing work.");
      return;
    }
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/complete-work`, {
        method: "POST",
        body: {
          completion_notes: completionNotes.trim() || "Service completed and tested.",
          after_photos: afterPhotos,
        },
      });
      setAfterPhotos([]);
      Alert.alert(
        "Work Completed!",
        `Invoice ${res.invoice.invoice_number} (₹${res.invoice.total_amount}). Completion commission ₹${res.completion_commission_deducted} deducted. Warranties activated!`
      );
      loadDetail(selectedJobId);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleRecordPayment = async () => {
    if (!selectedJobId) return;
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/payment`, {
        method: "POST",
        body: {
          payment_mode: paymentMode,
          amount: detail?.invoice?.total_amount,
          transaction_ref: txnRef.trim() || undefined,
          proof_image_url: paymentProofUrl || undefined,
        },
      });
      setPaymentProofUrl(null);
      Alert.alert("Payment Recorded", res.message);
      loadDetail(selectedJobId);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const handleLogReview = async () => {
    if (!selectedJobId) return;
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/review-log`, {
        method: "POST",
        body: { customer_rating: 5, customer_feedback: feedback.trim(), google_review_opened: true },
      });
      Alert.alert("Job Closed", res.message);
      setSelectedJobId(null);
      setDetail(null);
      loadJobs();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  if (selectedJobId && detail?.job) {
    const j = detail.job;
    const st = j.job_status;
    const rank = STEP_RANK[st] ?? 0;

    const rcList = (rcTab === "parts" ? rateCard?.spare_parts : rateCard?.services) || [];
    const filteredRc = rcList.filter((item: any) =>
      !rcSearch.trim()
        ? true
        : `${item.name} ${item.category_title || ""}`.toLowerCase().includes(rcSearch.trim().toLowerCase())
    );

    return (
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: OMAA_THEME.canvas }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView style={styles.container} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
          <TouchableOpacity onPress={() => { setSelectedJobId(null); setDetail(null); }} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={18} color={OMAA_THEME.brandBlue} />
            <Text style={styles.backText}>Back to My Jobs</Text>
          </TouchableOpacity>

          <View style={styles.stepperCard}>
            <View style={styles.stepperRow}>
              {JOB_STEPS.map((s, idx) => {
                const done = rank > idx;
                const current = rank === idx;
                return (
                  <View key={s.key} style={styles.stepItem}>
                    <View style={[styles.stepDot, done && styles.stepDotDone, current && styles.stepDotCurr]}>
                      <Text style={styles.stepNum}>{done ? "✓" : idx + 1}</Text>
                    </View>
                    <Text style={styles.stepLbl}>{s.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.orderId}>Booking #{j.order_id}</Text>
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>{st}</Text>
              </View>
            </View>
            <Text style={styles.customer}>{j.customer_name} • {j.service_category}</Text>
            <Text style={styles.meta}>📍 {j.address}</Text>
            <Text style={styles.meta}>🗓 {j.booking_date} • {j.time_slot}</Text>
            {j.customer_problem ? <Text style={styles.meta}>🔧 Problem: {j.customer_problem}</Text> : null}
            {j.admin_instructions ? <Text style={styles.adminNote}>Admin Note: {j.admin_instructions}</Text> : null}
            <Text style={styles.privacyTag}>🔒 Customer phone hidden — OMAA Admin manages calls</Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: OMAA_THEME.primaryBlue, marginTop: 12 }]}
              onPress={() => openMapsNavigation(j.customer_lat, j.customer_lng, j.address)}
            >
              <Ionicons name="navigate" size={16} color={OMAA_THEME.white} />
              <Text style={styles.btnText}>Open Google Maps Navigation</Text>
            </TouchableOpacity>
          </View>

          {["ACCEPTED", "ON_THE_WAY", "ARRIVED"].includes(st) && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>Step 1: Live Selfie & GPS Verification</Text>
              <Text style={styles.meta}>
                Arrive within {detail.gps_verification_radius_m}m of customer pin and capture a live selfie. Gallery uploads are disabled.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => setCamTarget("selfie")}>
                <Ionicons name="camera" size={18} color={OMAA_THEME.white} />
                <Text style={styles.btnText}>Capture Live Selfie + Verify GPS</Text>
              </TouchableOpacity>
            </View>
          )}

          {st === "SELFIE_VERIFIED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>Step 2: Admin One-Time OTP Verification</Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: OMAA_THEME.brandBlueDark, marginBottom: 14 }]}
                onPress={handleRequestOtp}
              >
                <Ionicons name="key" size={16} color={OMAA_THEME.white} />
                <Text style={styles.btnText}>Request OTP from OMAA Admin</Text>
              </TouchableOpacity>
              <FormInput
                label="Admin One-Time OTP"
                required
                keyboardType="number-pad"
                maxLength={6}
                placeholder="Enter 6-digit OTP from Admin"
                value={otpInput}
                onChangeText={(v) => setOtpInput(v.replace(/\D/g, ""))}
              />
              <TouchableOpacity style={styles.greenBtn} onPress={handleVerifyOtp}>
                <Text style={styles.btnText}>Verify OTP & Open Job</Text>
              </TouchableOpacity>
            </View>
          )}

          {["OTP_VERIFIED", "DIAGNOSIS_DONE"].includes(st) && (
            <>
              <View style={styles.card}>
                <Text style={styles.stepTitle}>Step 3: Diagnosis & Before-Service Photos</Text>
                <FormInput
                  label="Diagnosis Findings"
                  required
                  multiline
                  placeholder="Describe appliance fault & root cause..."
                  value={diagnosisNotes}
                  onChangeText={setDiagnosisNotes}
                />
                <FormInput
                  label="Service Details"
                  placeholder="Repair / service procedure needed"
                  value={serviceDetails}
                  onChangeText={setServiceDetails}
                />
                <FormInput
                  label="Work Notes (Optional)"
                  placeholder="Any spare part or safety notes"
                  value={workNotes}
                  onChangeText={setWorkNotes}
                />
                <TouchableOpacity style={styles.docBtn} onPress={() => setCamTarget("before")}>
                  <Ionicons name="camera-outline" size={16} color={OMAA_THEME.brandBlue} />
                  <Text style={styles.docBtnText}>Capture Before-Service Photo ({beforePhotos.length} added)</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveDiagnosis}>
                  <Text style={styles.btnText}>Save Diagnosis & Photos</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                <Text style={styles.stepTitle}>Step 4: Estimate (Central Rate Card)</Text>
                <FormInput
                  label="Search Central Rate Card"
                  placeholder="Search part or service..."
                  value={rcSearch}
                  onChangeText={setRcSearch}
                />
                <View style={styles.tabs}>
                  <TouchableOpacity style={[styles.tabBtn, rcTab === "parts" && styles.tabBtnActive]} onPress={() => setRcTab("parts")}>
                    <Text style={[styles.tabText, rcTab === "parts" && styles.tabTextActive]}>Spare Parts</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.tabBtn, rcTab === "services" && styles.tabBtnActive]} onPress={() => setRcTab("services")}>
                    <Text style={[styles.tabText, rcTab === "services" && styles.tabTextActive]}>Services</Text>
                  </TouchableOpacity>
                </View>

                {filteredRc.slice(0, 20).map((item: any) => {
                  const source = rcTab === "parts" ? "RATE_CARD" : "SERVICE";
                  const key = source === "RATE_CARD" ? `rc_${item.rate_card_id}` : `svc_${item.service_id}`;
                  const picked = selectedItems.find((x) => x.key === key);
                  const qty = picked?.quantity || 0;
                  return (
                    <View key={key} style={[styles.rcRow, qty > 0 && styles.rcRowPicked]}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.rcName}>{item.name}</Text>
                        <Text style={styles.rcSub}>
                          {item.category_title} • ₹{item.price}{item.labour_charges ? ` + ₹${item.labour_charges} lab` : ""}
                        </Text>
                      </View>
                      <View style={styles.qtyWrap}>
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => adjustItemQty(item, source, -1)}>
                          <Text style={styles.qtyBtnTxt}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.qtyVal}>{qty}</Text>
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => adjustItemQty(item, source, 1)}>
                          <Text style={styles.qtyBtnTxt}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                <View style={{ marginTop: 12 }}>
                  <FormInput label="Additional Charges (₹)" keyboardType="numeric" placeholder="0" value={additionalCharges} onChangeText={setAdditionalCharges} />
                  <FormInput label="Additional Charges Note" placeholder="e.g. Piping / Visiting" value={additionalNote} onChangeText={setAdditionalNote} />
                </View>

                <View style={styles.totalPreview}>
                  <Text style={styles.totalLbl}>Estimated Total ({selectedItems.length} items)</Text>
                  <Text style={styles.totalVal}>₹{estimateSubtotal.toFixed(2)}</Text>
                </View>

                <TouchableOpacity style={styles.greenBtn} onPress={handleSubmitEstimate}>
                  <Text style={styles.btnText}>Send Estimate for Customer Approval</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {st === "ESTIMATE_SUBMITTED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>⏳ Waiting for Customer Approval</Text>
              <Text style={styles.meta}>
                Estimate Total: ₹{Number(detail.estimate?.total_amount || 0).toFixed(2)}. Super Admin is confirming with the customer.
              </Text>
            </View>
          )}

          {st === "ESTIMATE_APPROVED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>✅ Estimate Approved — Ready to Start</Text>
              <TouchableOpacity style={styles.greenBtn} onPress={handleStartWork}>
                <Text style={styles.btnText}>Start Service Work</Text>
              </TouchableOpacity>
            </View>
          )}

          {st === "WORK_IN_PROGRESS" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>🔧 Work In Progress — Complete Job</Text>
              <TouchableOpacity style={styles.docBtn} onPress={() => setCamTarget("after")}>
                <Ionicons name="camera-outline" size={16} color={OMAA_THEME.brandBlue} />
                <Text style={styles.docBtnText}>Capture After-Service Photo ({afterPhotos.length} added) *</Text>
              </TouchableOpacity>
              <FormInput
                label="Work Completion Notes"
                required
                multiline
                placeholder="Describe repairs completed and testing done..."
                value={completionNotes}
                onChangeText={setCompletionNotes}
              />
              <TouchableOpacity style={styles.greenBtn} onPress={handleCompleteWork}>
                <Text style={styles.btnText}>Complete Work & Generate Invoice</Text>
              </TouchableOpacity>
            </View>
          )}

          {st === "WORK_COMPLETED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>💳 Collect Payment (₹{Number(detail.invoice?.total_amount || 0).toFixed(2)})</Text>
              <View style={styles.tabs}>
                {(["CASH", "UPI", "BANK_TRANSFER"] as const).map((m) => (
                  <TouchableOpacity key={m} style={[styles.tabBtn, paymentMode === m && styles.tabBtnActive]} onPress={() => setPaymentMode(m)}>
                    <Text style={[styles.tabText, paymentMode === m && styles.tabTextActive]}>{m.replace("_", " ")}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <FormInput label="Transaction Reference (Optional)" placeholder="UTR / UPI Reference ID" value={txnRef} onChangeText={setTxnRef} />
              <TouchableOpacity style={styles.docBtn} onPress={() => setCamTarget("payment")}>
                <Ionicons name="receipt-outline" size={16} color={OMAA_THEME.brandBlue} />
                <Text style={styles.docBtnText}>{paymentProofUrl ? "Payment Proof Captured" : "Capture Payment Proof (Optional)"}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.greenBtn} onPress={handleRecordPayment}>
                <Text style={styles.btnText}>Submit Payment Details</Text>
              </TouchableOpacity>
            </View>
          )}

          {["PAYMENT_RECORDED", "CLOSED"].includes(st) && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>⭐ OMAA Official Google Review QR</Text>
              <Text style={styles.meta}>Ask the customer to scan this QR to review OMAA Company on Google.</Text>
              {detail.review_qr?.qr_url ? (
                <Image source={{ uri: detail.review_qr.qr_url }} style={{ width: 210, height: 210, alignSelf: "center", marginVertical: 12 }} />
              ) : (
                <View style={styles.qrPlaceholder}>
                  <Ionicons name="qr-code" size={48} color={OMAA_THEME.brandBlue} />
                  <Text style={{ fontWeight: "800", color: OMAA_THEME.textPrimary, marginTop: 8 }}>OMAA GOOGLE REVIEW QR</Text>
                  <Text style={{ fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 4 }}>{detail.review_qr?.page_url || "Configure QR in Super Admin Settings"}</Text>
                </View>
              )}
              {st !== "CLOSED" && (
                <>
                  <FormInput label="Customer Feedback (Optional)" placeholder="Customer experience note..." value={feedback} onChangeText={setFeedback} />
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleLogReview}>
                    <Text style={styles.btnText}>Finish & Close Job</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}
        </ScrollView>

        <CameraCaptureModal
          visible={Boolean(camTarget)}
          title={
            camTarget === "selfie"
              ? "Live Selfie Check-In"
              : camTarget === "before"
              ? "Before-Service Photo"
              : camTarget === "after"
              ? "After-Service Photo"
              : "Payment Proof Photo"
          }
          subtitle={camTarget === "selfie" ? "Front camera only • Look directly at camera" : "Capture clear photo"}
          facing={camTarget === "selfie" ? "front" : "back"}
          onCapture={handleCameraCaptured}
          onClose={() => setCamTarget(null)}
        />
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerStrip}>
        <Text style={styles.headerTitle}>My Service Jobs</Text>
        <Text style={styles.headerSub}>Track active, completed & past jobs</Text>
      </View>

      <View style={styles.tabs}>
        {(["pending", "completed", "cancelled", "my"] as const).map((t) => (
          <TouchableOpacity key={t} style={[styles.tabBtn, tab === t && styles.tabBtnActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === "my" ? "ALL" : t.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.list} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadJobs} />}>
        {jobs.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="briefcase-outline" size={40} color={OMAA_THEME.textMuted} />
            <Text style={styles.emptyTitle}>No {tab} jobs found</Text>
            <Text style={styles.emptySub}>Accepted leads appear here immediately.</Text>
          </View>
        ) : (
          jobs.map((j) => (
            <TouchableOpacity key={j.booking_id} style={styles.card} onPress={() => loadDetail(j.booking_id)}>
              <View style={styles.rowBetween}>
                <Text style={styles.orderId}>Booking #{j.order_id}</Text>
                <View style={styles.statusPill}>
                  <Text style={styles.statusPillText}>{j.job_status}</Text>
                </View>
              </View>
              <Text style={styles.customer}>{j.customer_name} • {j.service_category}</Text>
              <Text style={styles.meta}>📍 {j.address}</Text>
              <Text style={styles.meta}>🗓 {j.booking_date} • {j.time_slot}</Text>
              <Text style={styles.tapPrompt}>Open Job Workflow →</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  headerStrip: { backgroundColor: OMAA_THEME.white, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10, borderBottomWidth: 1, borderColor: OMAA_THEME.border },
  headerTitle: { fontSize: 20, fontWeight: "900", color: OMAA_THEME.brandBlue },
  headerSub: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 2 },
  tabs: { flexDirection: "row", padding: 10, gap: 6, backgroundColor: OMAA_THEME.white, borderBottomWidth: 1, borderColor: OMAA_THEME.border },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: "center", backgroundColor: OMAA_THEME.surfaceMuted },
  tabBtnActive: { backgroundColor: OMAA_THEME.brandBlue },
  tabText: { fontSize: 11, fontWeight: "700", color: OMAA_THEME.textSecondary },
  tabTextActive: { color: OMAA_THEME.white },
  list: { padding: 14, paddingBottom: 40 },
  emptyBox: { alignItems: "center", marginTop: 56 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: OMAA_THEME.textPrimary, marginTop: 12 },
  emptySub: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 6 },
  card: { backgroundColor: OMAA_THEME.white, borderRadius: 16, padding: 15, marginBottom: 12, borderWidth: 1, borderColor: OMAA_THEME.border },
  stepperCard: { backgroundColor: OMAA_THEME.brandBlue, borderRadius: 16, padding: 14, marginBottom: 12 },
  stepperRow: { flexDirection: "row", justifyContent: "space-between" },
  stepItem: { alignItems: "center", flex: 1 },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.22)", justifyContent: "center", alignItems: "center" },
  stepDotDone: { backgroundColor: OMAA_THEME.softGreen },
  stepDotCurr: { backgroundColor: OMAA_THEME.white, borderWidth: 2, borderColor: OMAA_THEME.softGreen },
  stepNum: { color: OMAA_THEME.white, fontSize: 10, fontWeight: "900" },
  stepLbl: { color: "#E0E7FF", fontSize: 9, fontWeight: "700", marginTop: 4 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontWeight: "800", fontSize: 14, color: OMAA_THEME.brandBlue },
  statusPill: { backgroundColor: OMAA_THEME.softBlueBg, borderColor: OMAA_THEME.softBlueBorder, borderWidth: 1, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  statusPillText: { fontSize: 10, fontWeight: "800", color: OMAA_THEME.brandBlue },
  customer: { fontSize: 15, fontWeight: "800", color: OMAA_THEME.textPrimary, marginTop: 8 },
  meta: { fontSize: 12, color: OMAA_THEME.textSecondary, marginTop: 4 },
  adminNote: { fontSize: 12, color: OMAA_THEME.amber, backgroundColor: OMAA_THEME.amberBg, padding: 8, borderRadius: 8, marginTop: 6, fontWeight: "600" },
  privacyTag: { fontSize: 11, color: OMAA_THEME.textMuted, marginTop: 8 },
  tapPrompt: { fontSize: 12, color: OMAA_THEME.softGreenDark, fontWeight: "800", marginTop: 10 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  backText: { fontWeight: "800", color: OMAA_THEME.brandBlue, fontSize: 14 },
  stepTitle: { fontSize: 15, fontWeight: "800", color: OMAA_THEME.brandBlue, marginBottom: 10 },
  primaryBtn: { flexDirection: "row", gap: 8, justifyContent: "center", backgroundColor: OMAA_THEME.brandBlue, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 6 },
  greenBtn: { flexDirection: "row", gap: 8, justifyContent: "center", backgroundColor: OMAA_THEME.softGreen, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 6 },
  btnText: { color: OMAA_THEME.white, fontWeight: "800", fontSize: 14 },
  docBtn: { flexDirection: "row", gap: 8, justifyContent: "center", backgroundColor: OMAA_THEME.softBlueBg, borderWidth: 1.5, borderColor: OMAA_THEME.softBlueBorder, borderStyle: "dashed", borderRadius: 12, padding: 13, marginBottom: 12, alignItems: "center" },
  docBtnText: { color: OMAA_THEME.brandBlue, fontWeight: "800", fontSize: 12 },
  rcRow: { flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 10, borderWidth: 1, borderColor: OMAA_THEME.border, marginTop: 6 },
  rcRowPicked: { backgroundColor: OMAA_THEME.softGreenBg, borderColor: OMAA_THEME.softGreen },
  rcName: { fontSize: 12, fontWeight: "800", color: OMAA_THEME.textPrimary },
  rcSub: { fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 2 },
  qtyWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: OMAA_THEME.brandBlue, justifyContent: "center", alignItems: "center" },
  qtyBtnTxt: { color: OMAA_THEME.white, fontWeight: "900", fontSize: 16 },
  qtyVal: { fontSize: 14, fontWeight: "800", color: OMAA_THEME.textPrimary, minWidth: 18, textAlign: "center" },
  totalPreview: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: OMAA_THEME.softGreenBg, borderColor: OMAA_THEME.softGreenBorder, borderWidth: 1, padding: 12, borderRadius: 12, marginBottom: 10 },
  totalLbl: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.softGreenDark },
  totalVal: { fontSize: 17, fontWeight: "900", color: OMAA_THEME.softGreenDark },
  qrPlaceholder: { borderWidth: 2, borderStyle: "dashed", borderColor: OMAA_THEME.softBlueBorder, borderRadius: 14, padding: 24, alignItems: "center", marginVertical: 12, backgroundColor: OMAA_THEME.softBlueBg },
});
