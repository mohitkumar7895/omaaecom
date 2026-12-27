import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { adminRequest, setAdminCache, setAdminToken } from "../api/client";
import { OC_THEME } from "../theme";

const DEFAULT_EMAIL = "admin@omaacompany.com";
const DEFAULT_PASS = "OmaaAdmin@2026";

export default function LoginScreen({ onLoggedIn }: { onLoggedIn: (admin: any) => void }) {
  const [email, setEmail] = useState(DEFAULT_EMAIL);
  const [password, setPassword] = useState(DEFAULT_PASS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e?: string, p?: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await adminRequest("/admin/partner-ops/auth", {
        method: "POST",
        auth: false,
        body: { email: (e ?? email).trim(), password: p ?? password },
      });
      if (res?.token) {
        await setAdminToken(res.token);
        await setAdminCache(res.admin);
        onLoggedIn(res.admin);
      }
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Auto-login with built-in admin credentials
    handleLogin(DEFAULT_EMAIL, DEFAULT_PASS);
  }, []);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.card}>
        <View style={styles.logoWrap}>
          <Image
            source={require("../../assets/logoomaa.webp")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <Text style={styles.title}>OC Partner Admin</Text>
        <Text style={styles.subtitle}>Super Admin Control Center</Text>

        {error ? <Text style={styles.err}>{error}</Text> : null}

        <Text style={styles.label}>Admin Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="admin@omaacompany.com"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Password"
        />

        <TouchableOpacity
          style={styles.btn}
          onPress={() => handleLogin()}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Sign In</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: OC_THEME.brand,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: OC_THEME.card,
    borderRadius: 16,
    padding: 22,
    borderWidth: 1,
    borderColor: OC_THEME.line,
  },
  logoWrap: {
    alignItems: "center",
    marginBottom: 10,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: OC_THEME.brand,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: OC_THEME.muted,
    textAlign: "center",
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: OC_THEME.ink,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: OC_THEME.line,
    borderRadius: 8,
    padding: 11,
    fontSize: 14,
    marginBottom: 12,
    color: OC_THEME.ink,
    backgroundColor: OC_THEME.card,
  },
  btn: {
    backgroundColor: OC_THEME.brand,
    borderRadius: 8,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  btnText: {
    color: OC_THEME.white,
    fontWeight: "700",
    fontSize: 15,
  },
  err: {
    backgroundColor: "#fee2e2",
    color: OC_THEME.red,
    padding: 10,
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 12,
  },
});
