import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "omaa_partner_jwt_v2";
const PARTNER_CACHE_KEY = "omaa_partner_profile_v2";
const BASE_URL =
  (process.env.EXPO_PUBLIC_API_URL || "https://omaacompany.com/api").replace(/\/$/, "");

// Ultra-fast in-memory cache for instant 0ms tab/screen rendering
const memoryCache = new Map<string, any>();

export async function setPartnerToken(token: string | null) {
  if (!token) {
    memoryCache.clear();
    await AsyncStorage.multiRemove([TOKEN_KEY, PARTNER_CACHE_KEY]);
  } else {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  }
}

export async function getPartnerToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}

export async function setPartnerCache(partner: any | null) {
  if (!partner) {
    await AsyncStorage.removeItem(PARTNER_CACHE_KEY);
  } else {
    await AsyncStorage.setItem(PARTNER_CACHE_KEY, JSON.stringify(partner));
  }
}

export async function getPartnerCache(): Promise<any | null> {
  try {
    const raw = await AsyncStorage.getItem(PARTNER_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function getCachedJson<T = any>(key: string): Promise<T | null> {
  if (memoryCache.has(key)) {
    return memoryCache.get(key) as T;
  }
  try {
    const raw = await AsyncStorage.getItem(`cache_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as T;
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export async function setCachedJson(key: string, value: any): Promise<void> {
  memoryCache.set(key, value);
  try {
    await AsyncStorage.setItem(`cache_${key}`, JSON.stringify(value));
  } catch {
    // Non-blocking
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: { method?: string; body?: any; auth?: boolean; timeoutMs?: number } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (options.auth !== false) {
    const token = await getPartnerToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({ success: false, error: "Invalid server response" }));
    if (!res.ok) {
      const err: any = new Error(data?.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.code = data?.code;
      err.data = data;
      throw err;
    }
    return data as T;
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new Error("Server response timed out. Check internet connection and retry.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}
