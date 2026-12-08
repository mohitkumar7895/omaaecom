import React, { useEffect, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ActivityIndicator,
  StatusBar as RNStatusBar,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Notifications from "expo-notifications";
import { apiRequest, getPartnerToken } from "./src/api/client";
import AuthScreen from "./src/screens/AuthScreen";
import HomeScreen from "./src/screens/HomeScreen";
import LeadsScreen from "./src/screens/LeadsScreen";
import JobsScreen from "./src/screens/JobsScreen";
import EarningsScreen from "./src/screens/EarningsScreen";
import ProfileScreen from "./src/screens/ProfileScreen";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

type BottomTab = "home" | "leads" | "jobs" | "earnings" | "profile";

export default function App() {
  const [booting, setBooting] = useState(true);
  const [partner, setPartner] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<BottomTab>("home");

  useEffect(() => {
    (async () => {
      try {
        const token = await getPartnerToken();
        if (token) {
          const res = await apiRequest("/partner/profile");
          if (res?.partner) setPartner(res.partner);
        }
      } catch {
        setPartner(null);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!partner) return;
    (async () => {
      try {
        if (Platform.OS === "android") {
          await Notifications.setNotificationChannelAsync("omaa_lead_bell", {
            name: "OMAA New Lead Bell Alerts",
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 400, 250, 400],
          });
        }
        const { status } = await Notifications.requestPermissionsAsync();
        if (status === "granted") {
          const pushToken = await Notifications.getDevicePushTokenAsync().catch(() => null);
          if (pushToken?.data) {
            await apiRequest("/partner/auth/device-token", {
              method: "POST",
              body: {
                fcm_token: String(pushToken.data),
                platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
                app_version: "2.0.0",
              },
            }).catch(() => {});
          }
        }
      } catch {
        // Non-blocking when FCM google-services is not configured
      }
    })();
  }, [partner]);

  if (booting) {
    return (
      <SafeAreaView style={styles.boot}>
        <ActivityIndicator size="large" color="#4F46E5" />
      </SafeAreaView>
    );
  }

  if (!partner) {
    return (
      <>
        <StatusBar style="light" />
        <AuthScreen onAuthenticated={(p) => setPartner(p)} />
      </>
    );
  }

  const navItems: { id: BottomTab; label: string; icon: string }[] = [
    { id: "home", label: "Home", icon: "🏠" },
    { id: "leads", label: "Leads", icon: "🔔" },
    { id: "jobs", label: "My Jobs", icon: "🧰" },
    { id: "earnings", label: "Earnings", icon: "💰" },
    { id: "profile", label: "Profile", icon: "👤" },
  ];

  const androidTopPad = Platform.OS === "android" ? RNStatusBar.currentHeight || 24 : 0;

  return (
    <SafeAreaView style={[styles.root, { paddingTop: androidTopPad }]}>
      <StatusBar style="dark" />
      <View style={styles.body}>
        {activeTab === "home" && <HomeScreen partner={partner} onNavigateTab={setActiveTab} />}
        {activeTab === "leads" && <LeadsScreen onLeadAccepted={() => setActiveTab("jobs")} />}
        {activeTab === "jobs" && <JobsScreen />}
        {activeTab === "earnings" && <EarningsScreen />}
        {activeTab === "profile" && <ProfileScreen partner={partner} onLogout={() => setPartner(null)} />}
      </View>

      {/* 5-Tab Urban Company Style Bottom Navigation (SRS Section 21) */}
      <View style={styles.bottomBar}>
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <TouchableOpacity key={item.id} style={styles.navBtn} onPress={() => setActiveTab(item.id)}>
              <Text style={styles.navIcon}>{item.icon}</Text>
              <Text style={[styles.navText, active && styles.navTextActive]}>{item.label}</Text>
              {active && <View style={styles.activeDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0F172A" },
  root: { flex: 1, backgroundColor: "#F8FAFC" },
  body: { flex: 1 },
  bottomBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    paddingTop: 8,
    paddingBottom: Platform.OS === "android" ? 12 : 8,
  },
  navBtn: { flex: 1, alignItems: "center", justifyContent: "center" },
  navIcon: { fontSize: 16, marginBottom: 2 },
  navText: { fontSize: 11, fontWeight: "700", color: "#64748B" },
  navTextActive: { color: "#4F46E5", fontWeight: "900" },
  activeDot: { width: 18, height: 3, borderRadius: 2, backgroundColor: "#4F46E5", marginTop: 4 },
});
