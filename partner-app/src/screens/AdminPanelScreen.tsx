import React from "react";
import { SafeAreaView, View, TouchableOpacity, Text, StyleSheet, Platform, StatusBar as RNStatusBar } from "react-native";
import { StatusBar } from "expo-status-bar";
import { WebView } from "react-native-webview";
import { OC_ADMIN_HTML } from "./ocAdminHtml";

export default function AdminPanelScreen({ onExitAdmin }: { onExitAdmin: () => void }) {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" backgroundColor="#33399f" />
      <View style={styles.bar}>
        <TouchableOpacity style={styles.backBtn} onPress={onExitAdmin}>
          <Text style={styles.backTxt}>← Back to Login</Text>
        </TouchableOpacity>
      </View>
      <WebView
        originWhitelist={["*"]}
        source={{ html: OC_ADMIN_HTML, baseUrl: "https://omaacompany.com" }}
        javaScriptEnabled
        domStorageEnabled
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
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
  },
  backBtn: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  backTxt: {
    color: "#33399f",
    fontWeight: "700",
    fontSize: 12,
  },
});
