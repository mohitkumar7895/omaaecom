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
import { apiRequest } from "../api/client";
import FormInput from "../components/FormInput";
import CameraCaptureModal from "../components/CameraCaptureModal";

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

  // Camera target: selfie (front only) | before | after | payment
  const [camTarget, setCamTarget] = useState<null | "selfie" | "before" | "after" | "payment">(null);
  const [beforePhotos, setBeforePhotos] = useState<string[]>([]);
  const [afterPhotos, setAfterPhotos] = useState<string[]>([]);
  const [paymentProofUrl, setPaymentProofUrl] = useState<string | null>(null);

  // Form inputs
  const [otpInput, setOtpInput] = useState("");
  const [diagnosisNotes, setDiagnosisNotes] = useState("");
  const [serviceDetails, setServiceDetails] = useState("");
  const [workNotes, setWorkNotes] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI" | "BANK_TRANSFER">("UPI");
  const [txnRef, setTxnRef] = useState("");
  const [feedback, setFeedback] = useState("");

  // Central Rate Card Picker for Estimate
  const [rateCard, setRateCard] = useState<any>(null);
  const [rcTab, setRcTab] = useState<"parts" | "services">("parts");
  const [rcSearch, setRcSearch] = useState("");
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [additionalCharges, setAdditionalCharges] = useState("0");
  const [additionalNote, setAdditionalNote] = useState("");

  const loadJobs = async () => {
    setRefreshing(true);
    try {
      const res = await apiRequest(`/partner/jobs?tab=${tab}`);
      setJobs(res.jobs || []);
    } finally {
      setRefreshing(false);
    }
  };

  const loadDetail = async (bookingId: number) => {
    const res = await apiRequest(`/partner/jobs/${bookingId}`);
    setDetail(res);
    setSelectedJobId(bookingId);
    if (res?.diagnosis?.diagnosis_notes) setDiagnosisNotes(res.diagnosis.diagnosis_notes);
    if (res?.diagnosis?.service_details) setServiceDetails(res.diagnosis.service_details);
    if (res?.diagnosis?.work_notes) setWorkNotes(res.diagnosis.work_notes);
    if (!rateCard) {
      const rc = await apiRequest("/partner/rate-card").catch(() => null);
      if (rc?.success) setRateCard(rc);
    }
  };

  useEffect(() => {
    loadJobs();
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

    if (target === "before") {
      setBeforePhotos((prev) => [...prev, dataUri]);
      return;
    }
    if (target === "after") {
      setAfterPhotos((prev) => [...prev, dataUri]);
      return;
    }
    if (target === "payment") {
      setPaymentProofUrl(dataUri);
      return;
    }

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

  const estimateSubtotal = selectedItems.reduce(
    (sum, i) => sum + (i.unit_price + i.labour_charge) * i.quantity,
    0
  ) + Math.max(0, Number(additionalCharges || 0));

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
        style={{ flex: 1, backgroundColor: "#F8FAFC" }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity onPress={() => { setSelectedJobId(null); setDetail(null); }} style={styles.backBtn}>
            <Text style={styles.backText}>← Back to My Jobs</Text>
          </TouchableOpacity>

          {/* Visual Job Workflow Stepper */}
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
              <Text style={styles.orderId}>Order #{j.order_id}</Text>
              <Text style={styles.statusPill}>{st}</Text>
            </View>
            <Text style={styles.customer}>{j.customer_name} • {j.service_category}</Text>
            <Text style={styles.meta}>📍 {j.address}</Text>
            <Text style={styles.meta}>🗓 {j.booking_date} • {j.time_slot}</Text>
            {j.customer_problem ? <Text style={styles.meta}>🔧 Problem: {j.customer_problem}</Text> : null}
            {j.admin_instructions ? <Text style={styles.adminNote}>📌 Admin: {j.admin_instructions}</Text> : null}
            <Text style={styles.privacyTag}>🔒 Customer phone hidden — Admin handles all calls</Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: "#0284C7", marginTop: 10 }]}
              onPress={() => openMapsNavigation(j.customer_lat, j.customer_lng, j.address)}
            >
              <Text style={styles.btnText}>🗺 Open Map Navigation</Text>
            </TouchableOpacity>
          </View>

          {/* STEP 1: LIVE SELFIE + GPS + FACE & LIVENESS */}
          {["ACCEPTED", "ON_THE_WAY", "ARRIVED"].includes(st) && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>Step 1: Mandatory Live Selfie & GPS Check-In</Text>
              <Text style={styles.meta}>
                Reach within {detail.gps_verification_radius_m}m of customer pin and capture a live front-camera selfie. Gallery uploads are strictly disabled.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => setCamTarget("selfie")}>
                <Text style={styles.btnText}>📷 Capture Live Selfie + Verify GPS</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 2: ADMIN ONE-TIME OTP */}
          {st === "SELFIE_VERIFIED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>Step 2: Admin One-Time OTP Verification</Text>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#0F172A", marginBottom: 14 }]} onPress={handleRequestOtp}>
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
              <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyOtp}>
                <Text style={styles.btnText}>Verify OTP & Open Job</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 3 & 4: DIAGNOSIS + CENTRAL RATE CARD ESTIMATE */}
          {["OTP_VERIFIED", "DIAGNOSIS_DONE"].includes(st) && (
            <>
              <View style={styles.card}>
                <Text style={styles.stepTitle}>Step 3: Diagnosis & Before-Service Photos</Text>
                <FormInput
                  label="Diagnosis Findings"
                  required
                  multiline
                  placeholder="Describe the appliance fault & root cause..."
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
                  <Text style={styles.docBtnText}>
                    📷 Capture Before-Service Photo ({beforePhotos.length} captured)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveDiagnosis}>
                  <Text style={styles.btnText}>Save Diagnosis & Photos</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.card}>
                <Text style={styles.stepTitle}>Step 4: Estimate (Central Rate Card — Locked Rates)</Text>
                <FormInput
                  label="Search Central Rate Card"
                  placeholder="Search part or service (e.g. Gas, Capacitor, Filter)..."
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
                  <FormInput
                    label="Additional Charges (₹)"
                    keyboardType="numeric"
                    placeholder="0"
                    value={additionalCharges}
                    onChangeText={setAdditionalCharges}
                  />
                  <FormInput
                    label="Additional Charges Note"
                    placeholder="e.g. Piping / Visiting adjustment"
                    value={additionalNote}
                    onChangeText={setAdditionalNote}
                  />
                </View>

                <View style={styles.totalPreview}>
                  <Text style={styles.totalLbl}>Estimated Pre-GST Total ({selectedItems.length} items)</Text>
                  <Text style={styles.totalVal}>₹{estimateSubtotal.toFixed(2)}</Text>
                </View>

                <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#059669" }]} onPress={handleSubmitEstimate}>
                  <Text style={styles.btnText}>Send Estimate for Customer Approval</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {st === "ESTIMATE_SUBMITTED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>⏳ Waiting for Customer Approval</Text>
              <Text style={styles.meta}>
                Estimate Total: ₹{Number(detail.estimate?.total_amount || 0).toFixed(2)}. Super Admin is confirming with the customer. Work Start unlocks right after approval.
              </Text>
            </View>
          )}

          {st === "ESTIMATE_APPROVED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>✅ Estimate Approved! Ready to Start</Text>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#059669" }]} onPress={handleStartWork}>
                <Text style={styles.btnText}>Start Service Work</Text>
              </TouchableOpacity>
            </View>
          )}

          {st === "WORK_IN_PROGRESS" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>🔧 Work In Progress — Complete Job</Text>
              <TouchableOpacity style={styles.docBtn} onPress={() => setCamTarget("after")}>
                <Text style={styles.docBtnText}>
                  📷 Capture After-Service Photo ({afterPhotos.length} captured) *
                </Text>
              </TouchableOpacity>
              <FormInput
                label="Work Completion Notes"
                required
                multiline
                placeholder="Describe repairs completed and testing done..."
                value={completionNotes}
                onChangeText={setCompletionNotes}
              />
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#4F46E5" }]} onPress={handleCompleteWork}>
                <Text style={styles.btnText}>Complete Work & Generate Invoice</Text>
              </TouchableOpacity>
            </View>
          )}

          {st === "WORK_COMPLETED" && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>💳 Collect Customer Payment (₹{Number(detail.invoice?.total_amount || 0).toFixed(2)})</Text>
              <View style={styles.tabs}>
                {(["CASH", "UPI", "BANK_TRANSFER"] as const).map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.tabBtn, paymentMode === m && styles.tabBtnActive]}
                    onPress={() => setPaymentMode(m)}
                  >
                    <Text style={[styles.tabText, paymentMode === m && styles.tabTextActive]}>{m.replace("_", " ")}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <FormInput
                label="UPI / Bank Transaction Reference"
                placeholder="Enter UTR / Transaction ID (if UPI or Bank)"
                value={txnRef}
                onChangeText={setTxnRef}
              />
              <TouchableOpacity style={styles.docBtn} onPress={() => setCamTarget("payment")}>
                <Text style={styles.docBtnText}>
                  {paymentProofUrl ? "✓ Payment Screenshot/Receipt Captured" : "📷 Capture Payment Proof (Optional)"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#059669" }]} onPress={handleRecordPayment}>
                <Text style={styles.btnText}>Submit Payment Details</Text>
              </TouchableOpacity>
            </View>
          )}

          {["PAYMENT_RECORDED", "CLOSED"].includes(st) && (
            <View style={styles.card}>
              <Text style={styles.stepTitle}>⭐ OMAA Company Official Google Review QR</Text>
              <Text style={styles.meta}>Ask the customer to scan this QR to review OMAA Company on Google.</Text>
              {detail.review_qr?.qr_url ? (
                <Image source={{ uri: detail.review_qr.qr_url }} style={{ width: 210, height: 210, alignSelf: "center", marginVertical: 12 }} />
              ) : (
                <View style={styles.qrPlaceholder}>
                  <Text style={{ fontWeight: "800", color: "#0F172A" }}>OMAA OFFICIAL GOOGLE REVIEW QR</Text>
                  <Text style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>{detail.review_qr?.page_url || "Configure QR in Super Admin Settings"}</Text>
                </View>
              )}
              {st !== "CLOSED" && (
                <>
                  <FormInput
                    label="Customer Feedback Note (Optional)"
                    placeholder="Customer experience note..."
                    value={feedback}
                    onChangeText={setFeedback}
                  />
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
          subtitle={
            camTarget === "selfie"
              ? "Front camera only • Look directly at camera for liveness check"
              : "Capture clear photo of appliance / receipt"
          }
          facing={camTarget === "selfie" ? "front" : "back"}
          onCapture={handleCameraCaptured}
          onClose={() => setCamTarget(null)}
        />
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {(["pending", "completed", "cancelled", "my"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === "my" ? "ALL" : t.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadJobs} />}
      >
        {jobs.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No {tab} jobs found</Text>
            <Text style={styles.emptySub}>Accepted leads appear here immediately.</Text>
          </View>
        ) : (
          jobs.map((j) => (
            <TouchableOpacity key={j.booking_id} style={styles.card} onPress={() => loadDetail(j.booking_id)}>
              <View style={styles.rowBetween}>
                <Text style={styles.orderId}>Order #{j.order_id}</Text>
                <Text style={styles.statusPill}>{j.job_status}</Text>
              </View>
              <Text style={styles.customer}>{j.customer_name} • {j.service_category}</Text>
              <Text style={styles.meta}>📍 {j.address}</Text>
              <Text style={styles.meta}>🗓 {j.booking_date} • {j.time_slot}</Text>
              <Text style={styles.tapPrompt}>Tap to open job workflow →</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  tabs: { flexDirection: "row", padding: 10, gap: 6, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderColor: "#E2E8F0" },
  tabBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: "center", backgroundColor: "#F1F5F9" },
  tabBtnActive: { backgroundColor: "#0F172A" },
  tabText: { fontSize: 11, fontWeight: "700", color: "#475569" },
  tabTextActive: { color: "#FFFFFF" },
  list: { padding: 14, paddingBottom: 40 },
  emptyBox: { alignItems: "center", marginTop: 48 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: "#334155" },
  emptySub: { fontSize: 12, color: "#64748B", marginTop: 6 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 15, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  stepperCard: { backgroundColor: "#0F172A", borderRadius: 14, padding: 12, marginBottom: 12 },
  stepperRow: { flexDirection: "row", justifyContent: "space-between" },
  stepItem: { alignItems: "center", flex: 1 },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: "#334155", justifyContent: "center", alignItems: "center" },
  stepDotDone: { backgroundColor: "#10B981" },
  stepDotCurr: { backgroundColor: "#4F46E5", borderWidth: 2, borderColor: "#A5B4FC" },
  stepNum: { color: "#FFFFFF", fontSize: 10, fontWeight: "900" },
  stepLbl: { color: "#CBD5E1", fontSize: 9, fontWeight: "700", marginTop: 4 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontWeight: "800", fontSize: 14, color: "#0F172A" },
  statusPill: { fontSize: 11, fontWeight: "800", color: "#4338CA", backgroundColor: "#EEF2FF", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  customer: { fontSize: 15, fontWeight: "700", color: "#1E293B", marginTop: 6 },
  meta: { fontSize: 12, color: "#475569", marginTop: 4 },
  adminNote: { fontSize: 12, color: "#B45309", backgroundColor: "#FEF3C7", padding: 8, borderRadius: 8, marginTop: 6 },
  privacyTag: { fontSize: 11, color: "#64748B", marginTop: 8 },
  tapPrompt: { fontSize: 12, color: "#4F46E5", fontWeight: "700", marginTop: 8 },
  backBtn: { marginBottom: 10 },
  backText: { fontWeight: "800", color: "#4F46E5", fontSize: 14 },
  stepTitle: { fontSize: 15, fontWeight: "800", color: "#0F172A", marginBottom: 10 },
  primaryBtn: { backgroundColor: "#4F46E5", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 6 },
  btnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 14 },
  docBtn: { backgroundColor: "#EEF2FF", borderWidth: 1.5, borderColor: "#818CF8", borderStyle: "dashed", borderRadius: 12, padding: 13, marginBottom: 12, alignItems: "center" },
  docBtnText: { color: "#3730A3", fontWeight: "800", fontSize: 12 },
  rcRow: { flexDirection: "row", alignItems: "center", padding: 10, borderRadius: 10, borderWidth: 1, borderColor: "#E2E8F0", marginTop: 6 },
  rcRowPicked: { backgroundColor: "#EEF2FF", borderColor: "#4F46E5" },
  rcName: { fontSize: 12, fontWeight: "800", color: "#0F172A" },
  rcSub: { fontSize: 11, color: "#64748B", marginTop: 2 },
  qtyWrap: { flexDirection: "row", alignItems: "center", gap: 8 },
  qtyBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: "#0F172A", justifyContent: "center", alignItems: "center" },
  qtyBtnTxt: { color: "#FFFFFF", fontWeight: "900", fontSize: 16 },
  qtyVal: { fontSize: 14, fontWeight: "800", color: "#0F172A", minWidth: 18, textAlign: "center" },
  totalPreview: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#F1F5F9", padding: 12, borderRadius: 10, marginBottom: 10 },
  totalLbl: { fontSize: 12, fontWeight: "700", color: "#334155" },
  totalVal: { fontSize: 17, fontWeight: "900", color: "#0F172A" },
  qrPlaceholder: { borderWidth: 2, borderStyle: "dashed", borderColor: "#94A3B8", borderRadius: 12, padding: 24, alignItems: "center", marginVertical: 12 },
});
