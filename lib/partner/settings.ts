import pool from "@/lib/db";

export interface PartnerSystemSettings {
  lead_batch_size: number;
  lead_accept_timeout_sec: number;
  gps_verification_radius_m: number;
  otp_expiry_minutes: number;
  default_service_warranty_days: number;
  default_parts_warranty_days: number;
  default_min_wallet_balance: number;
  allow_negative_wallet_balance: boolean;
  max_negative_wallet_limit: number;
  visit_charge: number;
  google_review_qr_url: string | null;
  google_review_page_url: string | null;
  provider_geocoding: "MOCK" | "GOOGLE" | "NOMINATIM";
  provider_face_liveness: "MOCK" | "AWS_REKOGNITION" | "FACEPP";
  provider_push: "MOCK" | "FCM";
}

const DEFAULTS: PartnerSystemSettings = {
  lead_batch_size: 3,
  lead_accept_timeout_sec: 120,
  gps_verification_radius_m: 200,
  otp_expiry_minutes: 15,
  default_service_warranty_days: 45,
  default_parts_warranty_days: 90,
  default_min_wallet_balance: 500,
  allow_negative_wallet_balance: false,
  max_negative_wallet_limit: 0,
  visit_charge: 149,
  google_review_qr_url: null,
  google_review_page_url: null,
  provider_geocoding: "MOCK",
  provider_face_liveness: "MOCK",
  provider_push: "MOCK",
};

export async function getPartnerSystemSettings(): Promise<PartnerSystemSettings> {
  try {
    const [rows]: any = await pool.query(`SELECT * FROM partner_system_settings WHERE id = 1 LIMIT 1`);
    if (!rows || rows.length === 0) return DEFAULTS;
    const r = rows[0];
    return {
      lead_batch_size: Number(r.lead_batch_size ?? DEFAULTS.lead_batch_size),
      lead_accept_timeout_sec: Number(r.lead_accept_timeout_sec ?? DEFAULTS.lead_accept_timeout_sec),
      gps_verification_radius_m: Number(r.gps_verification_radius_m ?? DEFAULTS.gps_verification_radius_m),
      otp_expiry_minutes: Number(r.otp_expiry_minutes ?? DEFAULTS.otp_expiry_minutes),
      default_service_warranty_days: Number(r.default_service_warranty_days ?? DEFAULTS.default_service_warranty_days),
      default_parts_warranty_days: Number(r.default_parts_warranty_days ?? DEFAULTS.default_parts_warranty_days),
      default_min_wallet_balance: Number(r.default_min_wallet_balance ?? DEFAULTS.default_min_wallet_balance),
      allow_negative_wallet_balance: Boolean(r.allow_negative_wallet_balance),
      max_negative_wallet_limit: Number(r.max_negative_wallet_limit ?? DEFAULTS.max_negative_wallet_limit),
      visit_charge: Number(r.visit_charge ?? DEFAULTS.visit_charge),
      google_review_qr_url: r.google_review_qr_url || null,
      google_review_page_url: r.google_review_page_url || null,
      provider_geocoding: r.provider_geocoding || "MOCK",
      provider_face_liveness: r.provider_face_liveness || "MOCK",
      provider_push: r.provider_push || "MOCK",
    };
  } catch {
    return DEFAULTS;
  }
}
