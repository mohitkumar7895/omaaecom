import React, { useRef } from "react";
import { SafeAreaView, StyleSheet, Platform, StatusBar as RNStatusBar, Linking } from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { OC_PARTNER_HTML } from "./ocPartnerHtml";

export default function OcPartnerWebScreen({
  partner,
  onLogout,
}: {
  partner: any;
  onLogout: () => void;
}) {
  const webRef = useRef<WebView>(null);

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
        onMessage={(event) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg?.event === "logout") {
              onLogout();
            }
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
