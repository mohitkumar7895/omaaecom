import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Animated,
  PanResponder,
  TouchableOpacity,
  ActivityIndicator,
  Vibration,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { apiRequest } from "../api/client";
import { OMAA_THEME } from "../theme";

interface IncomingLeadPopupProps {
  lead: any | null;
  onDismiss: () => void;
  onAccepted: (acceptRes: any) => void;
}

const THUMB_SIZE = 54;
const TRACK_PADDING = 5;

export default function IncomingLeadPopup({
  lead,
  onDismiss,
  onAccepted,
}: IncomingLeadPopupProps) {
  const [liveLead, setLiveLead] = useState<any | null>(lead);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [trackWidth, setTrackWidth] = useState<number>(280);
  const [accepting, setAccepting] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [leadClosedState, setLeadClosedState] = useState<null | "EXPIRED" | "TAKEN">(null);

  const dragX = useRef(new Animated.Value(0)).current;
  const maxSlideRef = useRef(210);
  const acceptingRef = useRef(false);

  useEffect(() => {
    maxSlideRef.current = Math.max(80, trackWidth - THUMB_SIZE - TRACK_PADDING * 2);
  }, [trackWidth]);

  // Verify live status from Central Backend immediately when popup opens
  useEffect(() => {
    if (!lead) {
      setLiveLead(null);
      setSecondsLeft(0);
      setStatusError(null);
      setLeadClosedState(null);
      dragX.setValue(0);
      return;
    }

    setLiveLead(lead);
    setSecondsLeft(Math.max(0, Number(lead.seconds_remaining || 0)));
    setStatusError(null);
    setLeadClosedState(null);
    dragX.setValue(0);

    Vibration.vibrate([0, 450, 220, 450]);

    // Acknowledge push/popup delivery + verify live server state
    apiRequest(`/partner/leads/${lead.dispatch_id}/delivered`, { method: "POST" }).catch(() => {});
    apiRequest(`/partner/leads?dispatch_id=${lead.dispatch_id}`)
      .then((res) => {
        const latest = res?.leads?.[0];
        if (!latest) return;
        setLiveLead(latest);
        if (latest.dispatch_status === "EXPIRED_TAKEN") {
          setLeadClosedState("TAKEN");
          setSecondsLeft(0);
        } else if (latest.dispatch_status === "TIMEOUT" || Number(latest.seconds_remaining || 0) <= 0) {
          setLeadClosedState("EXPIRED");
          setSecondsLeft(0);
        } else if (latest.dispatch_status !== "PENDING") {
          setLeadClosedState("TAKEN");
          setSecondsLeft(0);
        } else {
          setSecondsLeft(Number(latest.seconds_remaining || 0));
        }
      })
      .catch(() => {});
  }, [lead?.dispatch_id]);

  // Server-seeded 1s countdown + periodic backend sync every 10s
  useEffect(() => {
    if (!liveLead || leadClosedState) return;
    if (secondsLeft <= 0) {
      setLeadClosedState("EXPIRED");
      return;
    }
    const tick = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setLeadClosedState("EXPIRED");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [liveLead, leadClosedState, secondsLeft > 0]);

  useEffect(() => {
    if (!liveLead || leadClosedState) return;
    const syncTimer = setInterval(() => {
      apiRequest(`/partner/leads?dispatch_id=${liveLead.dispatch_id}`)
        .then((res) => {
          const latest = res?.leads?.[0];
          if (!latest) return;
          if (latest.dispatch_status === "EXPIRED_TAKEN") {
            setLeadClosedState("TAKEN");
            setSecondsLeft(0);
          } else if (latest.dispatch_status === "TIMEOUT" || Number(latest.seconds_remaining || 0) <= 0) {
            setLeadClosedState("EXPIRED");
            setSecondsLeft(0);
          } else if (latest.dispatch_status === "PENDING") {
            setSecondsLeft(Number(latest.seconds_remaining || 0));
          }
        })
        .catch(() => {});
    }, 10000);
    return () => clearInterval(syncTimer);
  }, [liveLead?.dispatch_id, leadClosedState]);

  const triggerAccept = async () => {
    if (!liveLead || acceptingRef.current || leadClosedState) return;
    acceptingRef.current = true;
    setAccepting(true);
    setStatusError(null);
    try {
      const res = await apiRequest(`/partner/leads/${liveLead.dispatch_id}/accept`, {
        method: "POST",
      });
      onAccepted(res);
    } catch (e: any) {
      Animated.spring(dragX, { toValue: 0, useNativeDriver: false }).start();
      if (e.status === 409) {
        setLeadClosedState("TAKEN");
        setStatusError(e.message || "This lead was already assigned to another partner.");
      } else if (e.status === 410) {
        setLeadClosedState("EXPIRED");
        setStatusError("2-minute lead timer expired.");
      } else {
        setStatusError(e.message || "Network error while accepting lead. Please slide again.");
      }
    } finally {
      acceptingRef.current = false;
      setAccepting(false);
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !acceptingRef.current && !leadClosedState,
        onMoveShouldSetPanResponder: () => !acceptingRef.current && !leadClosedState,
        onPanResponderMove: (_, gestureState) => {
          const clamped = Math.max(0, Math.min(maxSlideRef.current, gestureState.dx));
          dragX.setValue(clamped);
        },
        onPanResponderRelease: (_, gestureState) => {
          const threshold = maxSlideRef.current * 0.72;
          if (gestureState.dx >= threshold) {
            Animated.timing(dragX, {
              toValue: maxSlideRef.current,
              duration: 120,
              useNativeDriver: false,
            }).start(() => triggerAccept());
          } else {
            Animated.spring(dragX, {
              toValue: 0,
              friction: 6,
              useNativeDriver: false,
            }).start();
          }
        },
      }),
    [leadClosedState, liveLead?.dispatch_id]
  );

  if (!liveLead) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const b = liveLead.booking || {};
  const visitCharge = Math.round(Number(liveLead.visit_charge ?? 149));

  return (
    <Modal visible={Boolean(liveLead)} transparent animationType="fade" onRequestClose={onDismiss}>
      {/* Dimmed backdrop keeping Partner Dashboard subtly visible behind popup */}
      <View style={styles.backdrop}>
        <View style={styles.popupCard}>
          {/* Blue Corporate Top Banner (NO OMAA logo inside popup!) */}
          <View style={styles.blueHeader}>
            <TouchableOpacity style={styles.closeIcon} onPress={onDismiss}>
              <Ionicons name="close" size={20} color="#E0E7FF" />
            </TouchableOpacity>
            <View style={styles.customerRow}>
              <View style={styles.avatarCircle}>
                <Ionicons name="person" size={28} color={OMAA_THEME.brandBlue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.customerName} numberOfLines={1}>
                  {b.customer_name || "Customer"}
                </Text>
                <View style={styles.requestSubRow}>
                  <Ionicons name="call-outline" size={13} color="#DBEAFE" />
                  <Text style={styles.customerRequestText}>Customer Request</Text>
                </View>
              </View>
            </View>
          </View>

          {/* White Lead Details Card — Strictly NO Booking ID & NO Estimated Service Charge */}
          <View style={styles.body}>
            <View style={styles.detailsCard}>
              <View style={styles.detailRow}>
                <View style={styles.detailIconBox}>
                  <Ionicons name="construct" size={20} color={OMAA_THEME.brandBlue} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.categoryTitle}>{b.service_category || "Service"}</Text>
                  <Text style={styles.serviceDetailText} numberOfLines={2}>
                    {liveLead.service_details || b.customer_problem || b.service_category}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Ionicons name="location" size={18} color={OMAA_THEME.brandBlue} style={{ marginTop: 2 }} />
                <Text style={styles.addressText} numberOfLines={3}>
                  {b.address || "Service address provided on accept"}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Ionicons name="calendar-outline" size={18} color={OMAA_THEME.brandBlue} />
                <Text style={styles.jobTimeLbl}>Job Time:</Text>
                <View style={styles.timePill}>
                  <Ionicons name="time-outline" size={13} color={OMAA_THEME.brandBlue} />
                  <Text style={styles.timePillText} numberOfLines={1}>
                    {b.booking_date || "Today"}, {b.time_slot || "Scheduled"}
                  </Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Text style={styles.rupeeGlyph}>₹</Text>
                <Text style={styles.visitLbl}>Visit Charge:</Text>
                <Text style={styles.visitAmt}>₹{visitCharge}</Text>
              </View>
            </View>

            {/* Countdown Timer Ring */}
            <View style={styles.timerSection}>
              <View style={[styles.timerCircle, leadClosedState && { borderColor: OMAA_THEME.rose }]}>
                <Text style={styles.timerText}>{mins}:{secs}</Text>
                <Text style={styles.timerMin}>Min</Text>
              </View>

              <View style={styles.newLeadPill}>
                <Ionicons name="headset" size={14} color={OMAA_THEME.white} />
                <Text style={styles.newLeadPillText}>
                  {leadClosedState === "TAKEN"
                    ? "Lead Assigned to Another Partner"
                    : leadClosedState === "EXPIRED"
                    ? "Lead Timer Expired"
                    : "New Service Lead"}
                </Text>
              </View>
            </View>

            {statusError ? (
              <View style={styles.errBox}>
                <Text style={styles.errText}>{statusError}</Text>
              </View>
            ) : null}

            {/* Samsung Incoming Call Style Slide-Right-to-Accept Bar (NO Reject Button) */}
            {leadClosedState ? (
              <TouchableOpacity style={styles.closedBtn} onPress={onDismiss}>
                <Text style={styles.closedBtnText}>Close Popup</Text>
              </TouchableOpacity>
            ) : (
              <View
                style={styles.sliderTrack}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              >
                <Text style={styles.sliderText}>
                  {accepting ? "Accepting Job..." : "Slide Right to Job Accept"}
                </Text>
                <View style={styles.chevronsWrap}>
                  <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.55)" />
                  <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.8)" />
                  <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
                </View>

                <Animated.View
                  {...panResponder.panHandlers}
                  style={[
                    styles.sliderThumb,
                    { transform: [{ translateX: dragX }] },
                  ]}
                >
                  {accepting ? (
                    <ActivityIndicator color={OMAA_THEME.softGreenDark} />
                  ) : (
                    <Ionicons name="call" size={24} color={OMAA_THEME.softGreenDark} />
                  )}
                </Animated.View>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.58)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  popupCard: {
    width: "100%",
    maxWidth: 390,
    backgroundColor: OMAA_THEME.white,
    borderRadius: 26,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 14,
  },
  blueHeader: {
    backgroundColor: "#1E40AF",
    paddingTop: 18,
    paddingBottom: 20,
    paddingHorizontal: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  closeIcon: {
    position: "absolute",
    top: 12,
    right: 12,
    padding: 6,
    zIndex: 5,
  },
  customerRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingRight: 28 },
  avatarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: OMAA_THEME.white,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#93C5FD",
  },
  customerName: { fontSize: 20, fontWeight: "900", color: OMAA_THEME.white },
  requestSubRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 },
  customerRequestText: { fontSize: 13, fontWeight: "600", color: "#DBEAFE" },
  body: { padding: 16, paddingBottom: 18 },
  detailsCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: "#DBEAFE",
  },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  detailIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },
  categoryTitle: { fontSize: 16, fontWeight: "900", color: "#1E3A8A" },
  serviceDetailText: { fontSize: 13, fontWeight: "600", color: OMAA_THEME.textPrimary, marginTop: 2 },
  divider: { height: 1, backgroundColor: "#E2E8F0", marginVertical: 10 },
  addressText: { flex: 1, fontSize: 13, fontWeight: "600", color: OMAA_THEME.textPrimary, lineHeight: 18 },
  jobTimeLbl: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.textSecondary },
  timePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#DBEAFE",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
  },
  timePillText: { fontSize: 11, fontWeight: "800", color: "#1E40AF", flexShrink: 1 },
  rupeeGlyph: { fontSize: 16, fontWeight: "900", color: "#1E40AF", width: 18, textAlign: "center" },
  visitLbl: { fontSize: 13, fontWeight: "700", color: OMAA_THEME.textSecondary },
  visitAmt: { fontSize: 16, fontWeight: "900", color: "#1E40AF" },
  timerSection: { alignItems: "center", marginTop: 14, marginBottom: 14 },
  timerCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 5,
    borderColor: "#22C55E",
    backgroundColor: OMAA_THEME.white,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  timerText: { fontSize: 19, fontWeight: "900", color: OMAA_THEME.textPrimary },
  timerMin: { fontSize: 10, fontWeight: "700", color: OMAA_THEME.textSecondary, marginTop: -2 },
  newLeadPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#1E40AF",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
  },
  newLeadPillText: { fontSize: 12, fontWeight: "800", color: OMAA_THEME.white },
  errBox: {
    backgroundColor: OMAA_THEME.roseBg,
    borderColor: OMAA_THEME.roseBorder,
    borderWidth: 1,
    borderRadius: 10,
    padding: 9,
    marginBottom: 10,
  },
  errText: { color: OMAA_THEME.rose, fontSize: 12, fontWeight: "700", textAlign: "center" },
  sliderTrack: {
    height: THUMB_SIZE + TRACK_PADDING * 2,
    borderRadius: 999,
    backgroundColor: "#16A34A",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
    position: "relative",
    overflow: "hidden",
  },
  sliderText: {
    color: OMAA_THEME.white,
    fontSize: 14,
    fontWeight: "900",
    marginLeft: 32,
  },
  chevronsWrap: {
    position: "absolute",
    right: 16,
    flexDirection: "row",
    alignItems: "center",
  },
  sliderThumb: {
    position: "absolute",
    left: TRACK_PADDING,
    top: TRACK_PADDING,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: OMAA_THEME.white,
    borderWidth: 3,
    borderColor: "#86EFAC",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
  },
  closedBtn: {
    backgroundColor: OMAA_THEME.surfaceMuted,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  closedBtnText: { color: OMAA_THEME.textPrimary, fontWeight: "800", fontSize: 14 },
});
