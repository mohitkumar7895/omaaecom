import React, { useEffect, useState } from "react";
import { SafeAreaView, View, TouchableOpacity, Text, StyleSheet, Platform, StatusBar as RNStatusBar, Linking, Modal, TextInput, ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { OC_ADMIN_HTML } from "./ocAdminHtml";

const ADMIN_RATING_HTML = `<!doctype html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OMAA Admin: कस्टमर रेटिंग</title>
<style>body{font-family:sans-serif;max-width:460px;margin:auto;padding:16px;background:#fff;color:#222}label{display:block;font-weight:700;margin-top:10px}input,select,button{box-sizing:border-box;width:100%;font:inherit;padding:12px;border:1px solid #889;border-radius:10px;margin-top:4px}button{background:#17803d;color:#fff;border:0;font-weight:800;margin-top:14px}li{border:1px solid #dde;border-radius:10px;padding:10px;margin-bottom:8px;list-style:none}ul{padding:0}</style></head><body>
<h2>कस्टमर से रेटिंग लें</h2>
<label>कस्टमर का नाम<input id="c"></label><label>कस्टमर का मोबाइल (10 अंक)<input id="m" inputmode="numeric" maxlength="10"></label>
<label>पार्टनर का नाम<input id="p"></label><label>सर्विस<input id="j"></label>
<button id="send">WhatsApp पर रेटिंग रिक्वेस्ट भेजें</button><p id="e" role="status"></p><ul id="l"></ul>
<script>
var $=function(i){return document.getElementById(i)},G='https://g.page/r/Cboe2hJIQuEoEAE/review',L=[];
try{L=JSON.parse(localStorage.getItem('oc-admin-rating'))||[]}catch(x){}
function save(){try{localStorage.setItem('oc-admin-rating',JSON.stringify(L))}catch(x){}}
function draw(){$('l').textContent='';L.forEach(function(r){var li=document.createElement('li'),t=document.createElement('div'),s=document.createElement('select');t.textContent=r.c+' · '+r.j+' · पार्टनर: '+r.p;s.setAttribute('aria-label','पार्टनर रेटिंग');['रेटिंग का इंतज़ार','1 ★','2 ★★','3 ★★★','4 ★★★★','5 ★★★★★'].forEach(function(o,i){s.add(new Option(o,i))});s.value=r.s;s.onchange=function(){r.s=+s.value;save()};li.append(t,s);$('l').appendChild(li)})}
$('send').onclick=function(){var c=$('c').value.trim(),m=$('m').value.trim(),p=$('p').value.trim(),j=$('j').value.trim();
if(!c||!p||!j||!/^[6-9][0-9]{9}$/.test(m)){$('e').textContent='सभी जानकारी और सही 10 अंकों का मोबाइल नंबर भरें।';return}
var text='नमस्ते '+c+', आपकी '+j+' सर्विस पूरी हो गई है।\\n\\n1) हमारे पार्टनर '+p+' को 1 से 5 तक रेटिंग दें: इसी मैसेज के जवाब में नंबर लिखें।\\n\\n2) Google पर OMAA Company को रेटिंग दें: '+G+'\\n\\nधन्यवाद, OMAA Company';
location.href='https://wa.me/91'+m+'?text='+encodeURIComponent(text);L.unshift({c:c,p:p,j:j,s:0});save();draw();$('e').textContent='WhatsApp खुलने पर Send दबाएँ।'};
draw();
</script></body></html>`;

export default function AdminPanelScreen({ onExitAdmin }: { onExitAdmin: () => void }) {
  const [showRating, setShowRating] = useState(false);
  const [pendingPartners, setPendingPartners] = useState<any[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [activeCat, setActiveCat] = useState("All");

  const loadPending = async () => {
    try {
      const raw = await AsyncStorage.getItem("omaa_pending_partners");
      setPendingPartners(raw ? JSON.parse(raw) : []);
    } catch {}
  };

  useEffect(() => {
    loadPending();
    const timer = setInterval(loadPending, 3000);
    return () => clearInterval(timer);
  }, []);

  const updatePartnerStatus = async (mobile: string, status: "APPROVED" | "REJECTED", reason?: string) => {
    try {
      const next = pendingPartners.map((p) =>
        String(p.mobile || "").trim() === String(mobile || "").trim()
          ? { ...p, status, rejectReason: reason || "" }
          : p
      );
      setPendingPartners(next);
      await AsyncStorage.setItem("omaa_pending_partners", JSON.stringify(next));
    } catch {}
  };

  const pendingOnly = pendingPartners.filter((p) => p.status === "PENDING");
  const approvedOnly = pendingPartners.filter((p) => p.status === "APPROVED");
  const CATS = ["All", "AC", "RO", "Refrigerator", "Washing machine", "Microwave", "Geyser", "Chimney"];
  const catCount = (c: string) =>
    c === "All"
      ? approvedOnly.length
      : approvedOnly.filter((p) =>
          (Array.isArray(p.services) ? p.services : []).some((s: string) =>
            s.toLowerCase().includes(c.toLowerCase())
          )
        ).length;
  const filteredApproved =
    activeCat === "All"
      ? approvedOnly
      : approvedOnly.filter((p) =>
          (Array.isArray(p.services) ? p.services : []).some((s: string) =>
            s.toLowerCase().includes(activeCat.toLowerCase())
          )
        );

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#33399f" />
      <View style={styles.bar}>
        <TouchableOpacity style={styles.backBtn} onPress={onExitAdmin}>
          <Text style={styles.backTxt}>← Back to Login</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.backBtn, showRating && { backgroundColor: "#17803d" }]}
          onPress={() => setShowRating((v) => !v)}
        >
          <Text style={styles.backTxt}>{showRating ? "← Admin Panel" : "⭐ कस्टमर रेटिंग"}</Text>
        </TouchableOpacity>
      </View>
      {pendingOnly.length > 0 && (
        <View style={{ backgroundColor: "#fff7d6", padding: 10, borderBottomWidth: 1, borderColor: "#e5d388" }}>
          <Text style={{ fontWeight: "800", color: "#6b4e00", marginBottom: 6 }}>
            🔔 New Partner Registrations ({pendingOnly.length})
          </Text>
          {pendingOnly.map((p, idx) => (
            <View
              key={String(p.mobile || idx)}
              style={{
                backgroundColor: "#fff",
                borderRadius: 10,
                padding: 10,
                marginBottom: 6,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontWeight: "700", color: "#1f2033" }}>{p.name || p.fullName || "Partner"}</Text>
                <Text style={{ fontSize: 12, color: "#5f6673" }}>
                  {p.mobile} · {p.city || ""} · {Array.isArray(p.services) ? p.services.join(", ") : ""}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowRejectInput(false);
                  setRejectReason("");
                  setSelectedPartner(p);
                }}
                style={{ backgroundColor: "#35379f", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 }}
              >
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>View Details</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
      {approvedOnly.length > 0 && (
        <View style={{ backgroundColor: "#eef4ff", padding: 10, borderBottomWidth: 1, borderColor: "#cfd8f3" }}>
          <Text style={{ fontWeight: "800", color: "#1e3a8a", marginBottom: 6 }}>
            ✅ Approved Partners ({approvedOnly.length})
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            {CATS.map((c) => (
              <TouchableOpacity
                key={c}
                onPress={() => setActiveCat(c)}
                style={{
                  backgroundColor: activeCat === c ? "#35379f" : "#fff",
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 16,
                  marginRight: 6,
                  borderWidth: 1,
                  borderColor: "#35379f",
                }}
              >
                <Text style={{ color: activeCat === c ? "#fff" : "#35379f", fontWeight: "700", fontSize: 12 }}>
                  {c} ({catCount(c)})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {filteredApproved.map((p, idx) => (
            <View
              key={String(p.mobile || idx)}
              style={{
                backgroundColor: "#fff",
                borderRadius: 10,
                padding: 10,
                marginBottom: 6,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={{ fontWeight: "700", color: "#1f2033" }}>
                  {p.name || p.fullName || "Partner"} {p.partnerId ? `(ID: ${p.partnerId})` : ""}
                </Text>
                <Text style={{ fontSize: 12, color: "#5f6673" }}>
                  {p.mobile} · {p.city || ""}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setShowRejectInput(false);
                  setRejectReason("");
                  setSelectedPartner(p);
                }}
                style={{ backgroundColor: "#35379f", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 }}
              >
                <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>View</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
      <Modal visible={!!selectedPartner} transparent animationType="fade" onRequestClose={() => setSelectedPartner(null)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 20 }}>
          <View style={{ backgroundColor: "#fff", borderRadius: 16, padding: 20 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", color: "#1f2033", marginBottom: 12 }}>
              Partner Registration Details
            </Text>
            {selectedPartner && (
              <View style={{ gap: 6, marginBottom: 16 }}>
                <Text style={{ fontSize: 14, color: "#1f2033" }}><Text style={{ fontWeight: "700" }}>Name:</Text> {selectedPartner.name || selectedPartner.fullName || "-"}</Text>
                <Text style={{ fontSize: 14, color: "#1f2033" }}><Text style={{ fontWeight: "700" }}>Partner ID:</Text> {selectedPartner.partnerId || "-"}</Text>
                <Text style={{ fontSize: 14, color: "#1f2033" }}><Text style={{ fontWeight: "700" }}>Mobile:</Text> {selectedPartner.mobile || "-"}</Text>
                <Text style={{ fontSize: 14, color: "#1f2033" }}><Text style={{ fontWeight: "700" }}>Email:</Text> {selectedPartner.email || "Not provided"}</Text>
                <Text style={{ fontSize: 14, color: "#1f2033" }}><Text style={{ fontWeight: "700" }}>City / Address:</Text> {selectedPartner.city || "-"}</Text>
                <Text style={{ fontSize: 14, color: "#1f2033" }}><Text style={{ fontWeight: "700" }}>Experience:</Text> {selectedPartner.experience || "-"}</Text>
                <Text style={{ fontSize: 14, color: "#1f2033" }}>
                  <Text style={{ fontWeight: "700" }}>Categories:</Text>{" "}
                  {Array.isArray(selectedPartner.services) ? selectedPartner.services.join(", ") : "-"}
                </Text>
                <Text style={{ fontSize: 14, color: "#1f2033" }}><Text style={{ fontWeight: "700" }}>KYC / Bank:</Text> {selectedPartner.kycStatus || "Pending upload"}</Text>
              </View>
            )}
            {showRejectInput && (
              <TextInput
                value={rejectReason}
                onChangeText={setRejectReason}
                placeholder="Reject करने का कारण लिखें..."
                style={{ borderWidth: 1, borderColor: "#c62828", borderRadius: 10, padding: 10, marginBottom: 12 }}
              />
            )}
            {selectedPartner?.status !== "APPROVED" && (
              <View style={{ flexDirection: "row", gap: 10 }}>
                <TouchableOpacity
                  onPress={() => {
                    if (selectedPartner) updatePartnerStatus(selectedPartner.mobile, "APPROVED");
                    setSelectedPartner(null);
                  }}
                  style={{ flex: 1, backgroundColor: "#15803d", paddingVertical: 12, borderRadius: 10, alignItems: "center" }}
                >
                  <Text style={{ color: "#fff", fontWeight: "800" }}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    if (!showRejectInput) {
                      setShowRejectInput(true);
                      return;
                    }
                    if (selectedPartner) updatePartnerStatus(selectedPartner.mobile, "REJECTED", rejectReason.trim() || "Rejected by Admin");
                    setSelectedPartner(null);
                  }}
                  style={{ flex: 1, backgroundColor: "#c62828", paddingVertical: 12, borderRadius: 10, alignItems: "center" }}
                >
                  <Text style={{ color: "#fff", fontWeight: "800" }}>{showRejectInput ? "Confirm Reject" : "Reject"}</Text>
                </TouchableOpacity>
              </View>
            )}
            <TouchableOpacity
              onPress={() => setSelectedPartner(null)}
              style={{ marginTop: 10, backgroundColor: "#eef0fb", paddingVertical: 10, borderRadius: 10, alignItems: "center" }}
            >
              <Text style={{ color: "#35379f", fontWeight: "700" }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <WebView
        originWhitelist={["*"]}
        source={{ html: showRating ? ADMIN_RATING_HTML : OC_ADMIN_HTML, baseUrl: "https://omaacompany.com" }}
        javaScriptEnabled
        domStorageEnabled
        onShouldStartLoadWithRequest={(req) => {
          const url = req.url || "";
          if (url.startsWith("https://wa.me/") || url.startsWith("tel:") || url.startsWith("https://g.page/")) {
            Linking.openURL(url).catch(() => {});
            return false;
          }
          return true;
        }}
        style={{ flex: 1 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#33399f",
    paddingTop: Platform.OS === "android" ? RNStatusBar.currentHeight || 0 : 0,
  },
  bar: {
    backgroundColor: "#24287a",
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  backBtn: {
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  backTxt: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
});
