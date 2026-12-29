import React, { useRef, useEffect } from "react";
import { SafeAreaView, StyleSheet, Platform, StatusBar as RNStatusBar, Linking } from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { OC_PARTNER_HTML } from "./ocPartnerHtml";
import { getPartnerToken } from "../api/client";

const API_BASE = (process.env.EXPO_PUBLIC_API_URL || "https://omaacompany.com/api").replace(/\/$/, "");

export default function OcPartnerWebScreen({
  partner,
  onLogout,
}: {
  partner: any;
  onLogout: () => void;
}) {
  const webRef = useRef<WebView>(null);

  useEffect(() => {
    (async () => {
      try {
        const token = await getPartnerToken();
        if (!token) return;
        const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
        const [dashRes, jobsRes] = await Promise.all([
          fetch(`${API_BASE}/partner/dashboard`, { headers }).then((r) => r.json()).catch(() => null),
          fetch(`${API_BASE}/partner/jobs`, { headers }).then((r) => r.json()).catch(() => null),
        ]);
        const payload = JSON.stringify({ dash: dashRes, jobs: jobsRes });
        webRef.current?.injectJavaScript(`
          (function(){
            try {
              var d = ${payload};
              if (d && d.dash && typeof d.dash.walletBalance === 'number') {
                window.cr = d.dash.walletBalance;
              }
              if (d && d.dash && typeof d.dash.leadsLeft === 'number' && window.plan) {
                window.plan.left = d.dash.leadsLeft;
                window.plan.save();
              }
              if (d && d.jobs && Array.isArray(d.jobs.jobs)) {
                var hl = document.getElementById('hl');
                if (hl) {
                  hl.innerHTML = d.jobs.jobs.map(function(j){
                    var st = j.status === 'COMPLETED' ? 'done' : j.status === 'CANCELLED' ? 'can' : j.status === 'REJECTED' ? 'rej' : j.status === 'REVISIT' ? 'rev' : 'acc';
                    return '<li data-s="'+st+'" data-id="'+(j.id||'')+'" data-a="'+(j.address||'')+'" data-issue="'+(j.issue||j.problem||'')+'" data-est="'+(j.estimateAmount||j.amount||0)+'"><b>'+(j.category||j.serviceName||'Service')+'</b><br>'+(j.customerName||'Customer')+'<br>'+(j.scheduledAt||j.date||'')+'<br>'+(j.status||'Accepted')+'</li>';
                  }).join('');
                }
              }
            } catch(e) {}
          })(); true;
        `);
      } catch {}
    })();
  }, []);

  const pName = partner?.name || "OMAA Partner";
  const pId = String(partner?.id || partner?.partnerId || "OMAA");
  const pMobile = partner?.mobile || partner?.phone || "";
  const pEmail = partner?.email || "";
  const pCategory = Array.isArray(partner?.categories)
    ? partner.categories.join(", ")
    : partner?.category || "Home Appliances";
  const pZone = partner?.zone || partner?.city || "Assigned Zone";

  const html = OC_PARTNER_HTML
    .replace(/Sample Partner/g, pName)
    .replace(/ID: 4826/g, `ID: ${pId}`)
    .replace(/ref=4826/g, `ref=${pId}`)
    .replace(/\+91 98XXX XXX00/g, pMobile || "Not provided")
    .replace(/partner@example\.com/g, pEmail || "Not provided")
    .replace(/AC &amp; Appliances/g, pCategory)
    .replace(/Ghaziabad Zone/g, pZone);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" backgroundColor="#fbfcfe" />
      <WebView
        ref={webRef}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://omaacompany.com" }}
        javaScriptEnabled
        domStorageEnabled
        mediaPlaybackRequiresUserAction={false}
        allowsInlineMediaPlayback
        textZoom={100}
        injectedJavaScriptBeforeContentLoaded={`
          window.AndroidBridge = {
            postMessage: function(msg) {
              if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(msg);
            }
          };
          true;
        `}
        onShouldStartLoadWithRequest={(req) => {
          const url = req.url || "";
          if (
            url.startsWith("tel:") ||
            url.startsWith("upi:") ||
            url.startsWith("phonepe:") ||
            url.startsWith("paytmmp:") ||
            url.startsWith("tez:") ||
            url.startsWith("https://wa.me/") ||
            url.startsWith("https://www.google.com/maps") ||
            url.startsWith("https://g.page/") ||
            url.startsWith("https://rzp.io/") ||
            url.startsWith("https://pages.razorpay.com/")
          ) {
            Linking.openURL(url).catch(() => {});
            return false;
          }
          return true;
        }}
        onMessage={async (event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg?.event === "logout") {
              onLogout();
              return;
            }
            const token = await getPartnerToken();
            if (!token || !msg?.event) return;
            fetch(`${API_BASE}/partner/events`, {
              method: "POST",
              headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
              body: JSON.stringify(msg),
            }).catch(() => {});
          } catch {}
        }}
        style={{ flex: 1 }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#fbfcfe",
    paddingTop: Platform.OS === "android" ? RNStatusBar.currentHeight || 0 : 0,
  },
});
