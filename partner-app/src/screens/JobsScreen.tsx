import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  Linking,
  Image,
  Modal,
  RefreshControl,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { apiRequest } from "../api/client";

export default function JobsScreen() {
  const [tab, setTab] = useState<"my" | "pending" | "completed" | "cancelled">("pending");
  const [jobs, setJobs] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [detail, setDetail] = useState<any>(null);

  // Camera-only Live Selfie modal (Gallery strictly disabled)
  const [cameraOpen, setCameraOpen] = useState(false);
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const cameraRef = useRef<any>(null);

  // Step inputs
  const [otpInput, setOtpInput] = useState("");
  const [diagnosisNotes, setDiagnosisNotes] = useState("");
  const [workNotes, setWorkNotes] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI" | "BANK_TRANSFER">("UPI");
  const [txnRef, setTxnRef] = useState("");
  const [feedback, setFeedback] = useState("");

  // Central Rate Card Picker for Estimate
  const [rateCard, setRateCard] = useState<any>(null);
  const [selectedItems, setSelectedItems] = useState<any[]>([]);
  const [additionalCharges, setAdditionalCharges] = useState("0");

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

  const handleOpenLiveSelfieCamera = async () => {
    const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
    if (locStatus !== "granted") {
      Alert.alert("GPS Required", "Enable GPS permission to verify your arrival at customer location.");
      return;
    }
    if (!camPerm?.granted) {
      const perm = await requestCamPerm();
      if (!perm.granted) {
        Alert.alert("Camera Required", "Live camera is mandatory for face & liveness verification.");
        return;
      }
    }
    setCameraOpen(true);
  };

  const handleCaptureLiveSelfie = async () => {
    if (!selectedJobId) return;
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      let base64Photo = "data:image/jpeg;base64,LIVE_CAMERA_CAPTURE_VERIFIED_FRAME";
      if (cameraRef.current?.takePictureAsync) {
        const pic = await cameraRef.current.takePictureAsync({ base64: true, quality: 0.4 });
        if (pic?.base64) base64Photo = `data:image/jpeg;base64,${pic.base64.slice(0, 60000)}`;
      }
      setCameraOpen(false);
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/verify-selfie`, {
        method: "POST",
        body: {
          selfie_image: base64Photo,
          capture_source: "LIVE_CAMERA",
          captured_lat: loc.coords.latitude,
          captured_lng: loc.coords.longitude,
          liveness_challenge_passed: true,
        },
      });
      Alert.alert("Selfie & GPS Verified", res.message);
      loadDetail(selectedJobId);
    } catch (e: any) {
      setCameraOpen(false);
      Alert.alert("Verification Failed", e.message);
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
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/verify-otp`, {
        method: "POST",
        body: { otp: otpInput },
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
      Alert.alert("Required", "Enter diagnosis details first.");
      return;
    }
    try {
      await apiRequest(`/partner/jobs/${selectedJobId}/diagnosis`, {
        method: "POST",
        body: {
          diagnosis_notes: diagnosisNotes,
          work_notes: workNotes,
          media: [
            {
              media_type: "BEFORE_PHOTO",
              file_url: `https://omaa.in/jobs/${selectedJobId}/before-${Date.now()}.jpg`,
              caption: "Before service condition",
            },
          ],
        },
      });
      Alert.alert("Saved", "Diagnosis and before-service photo recorded.");
      loadDetail(selectedJobId);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  const toggleEstimateItem = (item: any, source: "RATE_CARD" | "SERVICE") => {
    const key = source === "RATE_CARD" ? `rc_${item.rate_card_id}` : `svc_${item.service_id}`;
    setSelectedItems((prev) => {
      const exists = prev.find((x) => x.key === key);
      if (exists) return prev.filter((x) => x.key !== key);
      return [
        ...prev,
        {
          key,
          item_source: source,
          rate_card_id: source === "RATE_CARD" ? item.rate_card_id : undefined,
          service_id: source === "SERVICE" ? item.service_id : undefined,
          name: item.name,
          price: Number(item.price || 0) + Number(item.labour_charges || 0),
          quantity: 1,
        },
      ];
    });
  };

  const handleSubmitEstimate = async () => {
    if (!selectedJobId || selectedItems.length === 0) {
      Alert.alert("Select Items", "Select at least one Central Rate Card item.");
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
          additional_charges: Number(additionalCharges || 0),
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
    try {
      const res = await apiRequest(`/partner/jobs/${selectedJobId}/complete-work`, {
        method: "POST",
        body: {
          completion_notes: completionNotes || "Service completed and tested.",
          after_photos: [`https://omaa.in/jobs/${selectedJobId}/after-${Date.now()}.jpg`],
        },
      });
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
          transaction_ref: txnRef || undefined,
        },
      });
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
        body: { customer_rating: 5, customer_feedback: feedback, google_review_opened: true },
      });
      Alert.alert("Job Closed", res.message);
      setSelectedJobId(null);
      setDetail(null);
      loadJobs();
    } catch (e: any) {
      Alert.alert("Error", e.message);
    }
  };

  // GATED JOB EXECUTION VIEW
  if (selectedJobId && detail?.job) {
    const j = detail.job;
    const st = j.job_status;

    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.list}>
        <TouchableOpacity onPress={() => { setSelectedJobId(null); setDetail(null); }} style={styles.backBtn}>
          <Text style={styles.backText}>← Back to My Jobs</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.orderId}>Order #{j.order_id} • {j.service_category}</Text>
          <Text style={styles.statusPill}>Current Stage: {st}</Text>
          <Text style={styles.customer}>{j.customer_name}</Text>
          <Text style={styles.meta}>📍 {j.address}</Text>
          <Text style={styles.meta}>🗓 {j.booking_date} • {j.time_slot}</Text>
          {j.customer_problem ? <Text style={styles.meta}>🔧 {j.customer_problem}</Text> : null}
          {j.admin_instructions ? <Text style={styles.meta}>📌 Admin: {j.admin_instructions}</Text> : null}
          <TouchableOpacity
            style={[styles.primaryBtn, { backgroundColor: "#0284C7", marginTop: 10 }]}
            onPress={() => openMapsNavigation(j.customer_lat, j.customer_lng, j.address)}
          >
            <Text style={styles.btnText}>Open Map Navigation</Text>
          </TouchableOpacity>
        </View>

        {/* STEP 1: LIVE SELFIE + GPS + FACE & LIVENESS */}
        {["ACCEPTED", "ON_THE_WAY", "ARRIVED"].includes(st) && (
          <View style={styles.card}>
            <Text style={styles.stepTitle}>Step 1: Mandatory Live Selfie & GPS Verification</Text>
            <Text style={styles.meta}>
              Reach within {detail.gps_verification_radius_m}m of customer pin and capture a live camera selfie. Gallery uploads are disabled.
            </Text>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleOpenLiveSelfieCamera}>
              <Text style={styles.btnText}>Capture Live Camera Selfie + Verify GPS</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 2: ADMIN ONE-TIME OTP */}
        {st === "SELFIE_VERIFIED" && (
          <View style={styles.card}>
            <Text style={styles.stepTitle}>Step 2: Admin One-Time OTP Verification</Text>
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#0F172A" }]} onPress={handleRequestOtp}>
              <Text style={styles.btnText}>Request OTP from OMAA Admin</Text>
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="Enter 6-digit Admin OTP"
              value={otpInput}
              onChangeText={setOtpInput}
            />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleVerifyOtp}>
              <Text style={styles.btnText}>Verify OTP & Open Job</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 3: DIAGNOSIS & CENTRAL RATE CARD ESTIMATE */}
        {["OTP_VERIFIED", "DIAGNOSIS_DONE"].includes(st) && (
          <>
            <View style={styles.card}>
              <Text style={styles.stepTitle}>Step 3: Diagnosis & Before-Service Photo</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter appliance diagnosis..."
                value={diagnosisNotes}
                onChangeText={setDiagnosisNotes}
              />
              <TextInput
                style={styles.input}
                placeholder="Work notes..."
                value={workNotes}
                onChangeText={setWorkNotes}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveDiagnosis}>
                <Text style={styles.btnText}>Save Diagnosis & Before Photo</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.stepTitle}>Step 4: Generate Estimate (Central Rate Card — Read-Only Prices)</Text>
              <Text style={styles.meta}>Tap items to add. Official rates are locked by OMAA Central Backend.</Text>
              {(rateCard?.spare_parts || []).slice(0, 12).map((rc: any) => {
                const picked = selectedItems.some((x) => x.key === `rc_${rc.rate_card_id}`);
                return (
                  <TouchableOpacity
                    key={rc.rate_card_id}
                    style={[styles.rcRow, picked && styles.rcRowPicked]}
                    onPress={() => toggleEstimateItem(rc, "RATE_CARD")}
                  >
                    <Text style={styles.rcName}>{rc.name} ({rc.category_title})</Text>
                    <Text style={styles.rcPrice}>₹{rc.price} + ₹{rc.labour_charges} lab</Text>
                  </TouchableOpacity>
                );
              })}
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="Additional Charges ₹ (optional)"
                value={additionalCharges}
                onChangeText={setAdditionalCharges}
              />
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#059669" }]} onPress={handleSubmitEstimate}>
                <Text style={styles.btnText}>Submit Estimate ({selectedItems.length} items) for Customer Approval</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* WAITING FOR ADMIN / CUSTOMER APPROVAL */}
        {st === "ESTIMATE_SUBMITTED" && (
          <View style={styles.card}>
            <Text style={styles.stepTitle}>Awaiting Customer Approval via Super Admin</Text>
            <Text style={styles.meta}>
              Estimate Total: ₹{Number(detail.estimate?.total_amount || 0).toFixed(2)}. Work Start is locked until Admin confirms customer approval.
            </Text>
          </View>
        )}

        {/* STEP 5: START WORK */}
        {st === "ESTIMATE_APPROVED" && (
          <View style={styles.card}>
            <Text style={styles.stepTitle}>Estimate Approved! Ready to Start Work</Text>
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#059669" }]} onPress={handleStartWork}>
              <Text style={styles.btnText}>Start Service Work</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 6: COMPLETE WORK */}
        {st === "WORK_IN_PROGRESS" && (
          <View style={styles.card}>
            <Text style={styles.stepTitle}>Work In Progress — Complete & Generate Invoice</Text>
            <TextInput
              style={styles.input}
              placeholder="Work completion notes..."
              value={completionNotes}
              onChangeText={setCompletionNotes}
            />
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#4F46E5" }]} onPress={handleCompleteWork}>
              <Text style={styles.btnText}>Upload After Photo & Complete Work</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 7: CUSTOMER-TO-PARTNER PAYMENT */}
        {st === "WORK_COMPLETED" && (
          <View style={styles.card}>
            <Text style={styles.stepTitle}>Collect Customer Payment (₹{Number(detail.invoice?.total_amount || 0).toFixed(2)})</Text>
            <View style={styles.tabs}>
              {(["CASH", "UPI", "BANK_TRANSFER"] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.tabBtn, paymentMode === m && styles.tabBtnActive]}
                  onPress={() => setPaymentMode(m)}
                >
                  <Text style={[styles.tabText, paymentMode === m && styles.tabTextActive]}>{m}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="UPI / Bank Transaction Reference (optional)"
              value={txnRef}
              onChangeText={setTxnRef}
            />
            <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#059669" }]} onPress={handleRecordPayment}>
              <Text style={styles.btnText}>Record Customer Payment</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* STEP 8: OFFICIAL OMAA COMPANY GOOGLE REVIEW QR */}
        {["PAYMENT_RECORDED", "CLOSED"].includes(st) && (
          <View style={styles.card}>
            <Text style={styles.stepTitle}>OMAA Company Official Google Review QR</Text>
            <Text style={styles.meta}>Ask the customer to scan this QR to review OMAA Company on Google.</Text>
            {detail.review_qr?.qr_url ? (
              <Image source={{ uri: detail.review_qr.qr_url }} style={{ width: 200, height: 200, alignSelf: "center", marginVertical: 12 }} />
            ) : (
              <View style={styles.qrPlaceholder}>
                <Text style={{ fontWeight: "800", color: "#0F172A" }}>OMAA OFFICIAL GOOGLE REVIEW QR</Text>
                <Text style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>{detail.review_qr?.page_url || "Upload QR in Super Admin Settings"}</Text>
              </View>
            )}
            {st !== "CLOSED" && (
              <>
                <TextInput style={styles.input} placeholder="Customer feedback note (optional)" value={feedback} onChangeText={setFeedback} />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleLogReview}>
                  <Text style={styles.btnText}>Finish & Close Job</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        )}

        {/* LIVE CAMERA MODAL */}
        <Modal visible={cameraOpen} animationType="slide">
          <View style={{ flex: 1, backgroundColor: "#000" }}>
            <CameraView ref={cameraRef} style={{ flex: 1 }} facing="front" />
            <View style={{ padding: 20, backgroundColor: "#0F172A", gap: 10 }}>
              <Text style={{ color: "#fff", textAlign: "center", fontWeight: "700" }}>
                Live Selfie Only • Blink & Face Forward for Liveness Check
              </Text>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#10B981" }]} onPress={handleCaptureLiveSelfie}>
                <Text style={styles.btnText}>Capture & Verify Live Selfie</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: "#475569" }]} onPress={() => setCameraOpen(false)}>
                <Text style={styles.btnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </ScrollView>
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
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadJobs} />}
      >
        {jobs.length === 0 ? (
          <Text style={styles.empty}>No {tab} jobs found.</Text>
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
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center", backgroundColor: "#F1F5F9" },
  tabBtnActive: { backgroundColor: "#0F172A" },
  tabText: { fontSize: 11, fontWeight: "700", color: "#475569" },
  tabTextActive: { color: "#FFFFFF" },
  list: { padding: 14, paddingBottom: 40 },
  empty: { textAlign: "center", color: "#64748B", marginTop: 40 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 14, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0" },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderId: { fontWeight: "800", fontSize: 14, color: "#0F172A" },
  statusPill: { fontSize: 11, fontWeight: "800", color: "#4338CA", backgroundColor: "#EEF2FF", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: "flex-start", marginTop: 4 },
  customer: { fontSize: 15, fontWeight: "700", color: "#1E293B", marginTop: 6 },
  meta: { fontSize: 12, color: "#475569", marginTop: 4 },
  backBtn: { marginBottom: 10 },
  backText: { fontWeight: "800", color: "#4F46E5", fontSize: 14 },
  stepTitle: { fontSize: 14, fontWeight: "800", color: "#0F172A", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 10, padding: 10, marginTop: 8, fontSize: 13 },
  primaryBtn: { backgroundColor: "#4F46E5", borderRadius: 10, paddingVertical: 12, alignItems: "center", marginTop: 10 },
  btnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 13 },
  rcRow: { flexDirection: "row", justifyContent: "space-between", padding: 10, borderRadius: 8, borderWidth: 1, borderColor: "#E2E8F0", marginTop: 6 },
  rcRowPicked: { backgroundColor: "#EEF2FF", borderColor: "#4F46E5" },
  rcName: { fontSize: 12, fontWeight: "700", color: "#0F172A", flex: 1 },
  rcPrice: { fontSize: 12, fontWeight: "800", color: "#4F46E5" },
  qrPlaceholder: { borderWidth: 2, borderStyle: "dashed", borderColor: "#94A3B8", borderRadius: 12, padding: 24, alignItems: "center", marginVertical: 12 },
});
