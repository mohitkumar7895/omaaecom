import React from "react";
import { View, Text, Image, ActivityIndicator, StyleSheet } from "react-native";
import { OMAA_THEME } from "../theme";

export default function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoCard}>
        <Image
          source={require("../../assets/logoomaa.webp")}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>
      <Text style={styles.title}>OMAA Partner 2.0</Text>
      <Text style={styles.subtitle}>Verified Service Partner Ecosystem</Text>
      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color={OMAA_THEME.softGreen} />
      </View>
      <View style={styles.footerBadge}>
        <View style={styles.greenDot} />
        <Text style={styles.footerText}>Powered by OMAA Company</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: OMAA_THEME.white,
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  logoCard: {
    backgroundColor: OMAA_THEME.white,
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 26,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.softBlueBorder,
    shadowColor: OMAA_THEME.brandBlue,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
    marginBottom: 22,
  },
  logo: { width: 200, height: 82 },
  title: { fontSize: 24, fontWeight: "900", color: OMAA_THEME.brandBlue, letterSpacing: 0.3 },
  subtitle: { fontSize: 13, color: OMAA_THEME.textSecondary, marginTop: 6, fontWeight: "600" },
  loaderWrap: { marginTop: 32 },
  footerBadge: {
    position: "absolute",
    bottom: 40,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: OMAA_THEME.softGreenBg,
    borderColor: OMAA_THEME.softGreenBorder,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  greenDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: OMAA_THEME.softGreen },
  footerText: { fontSize: 12, fontWeight: "700", color: OMAA_THEME.softGreenDark },
});
