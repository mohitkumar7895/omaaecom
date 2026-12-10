import React, { useEffect, useRef, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  StatusBar as RNStatusBar,
  AppState,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { apiRequest, getPartnerToken } from "./src/api/client";
import SplashScreen from "./src/screens/SplashScreen";
import AuthScreen from "./src/screens/AuthScreen";
import HomeScreen from "./src/screens/HomeScreen";
import LeadsScreen from "./src/screens/LeadsScreen";
import JobsScreen from "./src/screens/JobsScreen";
import EarningsScreen from "./src/screens/EarningsScreen";
import ProfileScreen, { ProfileSection } from "./src/screens/ProfileScreen";
import IncomingLeadPopup from "./src/components/IncomingLeadPopup";
import { OMAA_THEME } from "./src/theme";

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
  const [profileSection, setProfileSection] = useState<ProfileSection>("menu");

  // Global Incoming Lead Popup state (renders right over Dashboard)
  const [incomingLead, setIncomingLead] = useState<any | null>(null);
  const dismissedDispatchIds = useRef<Set<number>>(new Set());

  const checkForNewLeads = async (explicitDispatchId?: number) => {
    try {
      const url = explicitDispatchId
        ? `/partner/leads?dispatch_id=${explicitDispatchId}`
        : "/partner/leads?tab=new";
      const res = await apiRequest(url);
      const list = res?.leads || [];
      if (list.length === 0) return;

      const candidate = list[0];
      const dispId = Number(candidate.dispatch_id);
      if (!explicitDispatchId && dismissedDispatchIds.current.has(dispId)) return;
      if (candidate.dispatch_status === "PENDING" && Number(candidate.seconds_remaining || 0) > 0) {
        setIncomingLead(candidate);
      }
    } catch {
      // Silent background poll
    }
  };

  useEffect(() => {
    (async () => {
      const minSplashDelay = new Promise((r) => setTimeout(r, 900));
      try {
        const token = await getPartnerToken();
        if (token) {
          const res = await apiRequest("/partner/profile");
          if (res?.partner) setPartner(res.partner);
        }
      } catch {
        setPartner(null);
      } finally {
        await minSplashDelay;
        setBooting(false);
      }
    })();
  }, []);

  // Push Registration + Notification Listeners + Active Foreground Lead Polling
  useEffect(() => {
    if (!partner || partner.kyc_status !== "APPROVED" || !partner.is_active) return;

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
        // Non-blocking when FCM is not configured
      }
    })();

    // Initial check + every 8s poll
    checkForNewLeads();
    const poll = setInterval(() => checkForNewLeads(), 8000);

    // Check immediately when returning from background
    const appSub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") checkForNewLeads();
    });

    // Wake popup immediately on push notification arrival or tap
    const recvSub = Notifications.addNotificationReceivedListener((notif) => {
      const dispId = Number(notif?.request?.content?.data?.dispatch_id || 0);
      checkForNewLeads(dispId > 0 ? dispId : undefined);
    });
    const respSub = Notifications.addNotificationResponseReceivedListener((resp) => {
      const dispId = Number(resp?.notification?.request?.content?.data?.dispatch_id || 0);
      checkForNewLeads(dispId > 0 ? dispId : undefined);
    });

    return () => {
      clearInterval(poll);
      appSub.remove();
      recvSub.remove();
      respSub.remove();
    };
  }, [partner?.id, partner?.kyc_status, partner?.is_active]);

  if (booting) {
    return (
      <>
        <StatusBar style="dark" />
        <SplashScreen />
      </>
    );
  }

  if (!partner) {
    return (
      <>
        <StatusBar style="dark" />
        <AuthScreen onAuthenticated={(p) => setPartner(p)} />
      </>
    );
  }

  const navItems: {
    id: BottomTab;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    activeIcon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { id: "home", label: "Home", icon: "home-outline", activeIcon: "home" },
    { id: "leads", label: "Leads", icon: "flash-outline", activeIcon: "flash" },
    { id: "jobs", label: "My Jobs", icon: "briefcase-outline", activeIcon: "briefcase" },
    { id: "earnings", label: "Earnings", icon: "wallet-outline", activeIcon: "wallet" },
    { id: "profile", label: "Profile", icon: "person-outline", activeIcon: "person" },
  ];

  const androidTopPad = Platform.OS === "android" ? RNStatusBar.currentHeight || 24 : 0;

  return (
    <SafeAreaView style={[styles.root, { paddingTop: androidTopPad }]}>
      <StatusBar style="dark" />
      <View style={styles.body}>
        {activeTab === "home" && (
          <HomeScreen
            partner={partner}
            onNavigateTab={(t) => {
              if (t === "profile") setProfileSection("menu");
              setActiveTab(t);
            }}
            onOpenProfileSection={(sec) => {
              setProfileSection(sec);
              setActiveTab("profile");
            }}
          />
        )}
        {activeTab === "leads" && (
          <LeadsScreen
            onLeadAccepted={() => setActiveTab("jobs")}
            onOpenLeadPopup={(leadItem) => {
              dismissedDispatchIds.current.delete(Number(leadItem.dispatch_id));
              setIncomingLead(leadItem);
            }}
          />
        )}
        {activeTab === "jobs" && <JobsScreen />}
        {activeTab === "earnings" && <EarningsScreen />}
        {activeTab === "profile" && (
          <ProfileScreen
            partner={partner}
            initialSection={profileSection}
            onLogout={() => {
              setIncomingLead(null);
              setProfileSection("menu");
              setPartner(null);
            }}
          />
        )}
      </View>

      {/* Samsung Incoming Call Style Lead Popup (Overlays Dashboard with Dimmed Backdrop) */}
      <IncomingLeadPopup
        lead={incomingLead}
        onDismiss={() => {
          if (incomingLead?.dispatch_id) {
            dismissedDispatchIds.current.add(Number(incomingLead.dispatch_id));
          }
          setIncomingLead(null);
        }}
        onAccepted={(res) => {
          setIncomingLead(null);
          Alert.alert(
            "Job Accepted!",
            `Acceptance commission ₹${Number(res.acceptance_commission_deducted || 0).toFixed(2)} deducted. Wallet Balance: ₹${Number(res.wallet_balance || 0).toFixed(2)}`
          );
          setActiveTab("jobs");
        }}
      />

      {/* 5-Tab Bottom Navigation: Home | Leads | My Jobs | Earnings | Profile */}
      <View style={styles.bottomBar}>
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <TouchableOpacity
              key={item.id}
              style={styles.navBtn}
              onPress={() => {
                if (item.id === "profile") setProfileSection("menu");
                setActiveTab(item.id);
              }}
            >
              <Ionicons
                name={active ? item.activeIcon : item.icon}
                size={21}
                color={active ? OMAA_THEME.brandBlue : OMAA_THEME.textMuted}
              />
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
  root: { flex: 1, backgroundColor: OMAA_THEME.canvas },
  body: { flex: 1 },
  bottomBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderColor: OMAA_THEME.border,
    backgroundColor: OMAA_THEME.white,
    paddingTop: 8,
    paddingBottom: Platform.OS === "android" ? 12 : 8,
  },
  navBtn: { flex: 1, alignItems: "center", justifyContent: "center" },
  navText: { fontSize: 11, fontWeight: "700", color: OMAA_THEME.textMuted, marginTop: 3 },
  navTextActive: { color: OMAA_THEME.brandBlue, fontWeight: "900" },
  activeDot: { width: 20, height: 3, borderRadius: 2, backgroundColor: OMAA_THEME.softGreen, marginTop: 4 },
});
