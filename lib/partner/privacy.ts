/**
 * STRICT CUSTOMER PRIVACY LAYER (SRS Section 4 & Final Development Rules)
 * Partner must NEVER receive customer mobile number, phone, or email.
 * All customer communication is handled exclusively by Super Admin.
 */

export interface PartnerSafeBookingDTO {
  booking_id: number;
  order_id: string;
  booking_source: string;
  customer_name: string;
  service_category: string;
  category_id: number | null;
  services: any[];
  address: string;
  customer_lat: number | null;
  customer_lng: number | null;
  address_pin_verified: boolean;
  booking_date: string | null;
  time_slot: string | null;
  customer_problem: string | null;
  admin_instructions: string | null;
  job_status: string;
  total_amount: number;
  payment_status: string;
  accepted_at: string | null;
  arrived_at: string | null;
  selfie_verified_at: string | null;
  otp_verified_at: string | null;
  work_started_at: string | null;
  work_completed_at: string | null;
  created_at: string | null;
}

function parseServices(raw: any): any[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Strips any 10-digit Indian phone numbers accidentally embedded inside free-text notes.
 */
function maskAccidentalPhoneNumbers(text: string | null | undefined): string | null {
  if (!text) return null;
  return text.replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, "[REDACTED_BY_PRIVACY_POLICY]");
}

export function toPartnerBookingDTO(row: any): PartnerSafeBookingDTO {
  return {
    booking_id: Number(row.id || row.booking_id),
    order_id: String(row.order_id || ""),
    booking_source: String(row.booking_source || "WEBSITE"),
    customer_name: String(row.customer_name || "Customer"),
    service_category: String(row.category || row.service_category || "General Service"),
    category_id: row.category_id ? Number(row.category_id) : null,
    services: parseServices(row.services),
    address: maskAccidentalPhoneNumbers(row.address) || "",
    customer_lat: row.customer_lat !== null && row.customer_lat !== undefined ? Number(row.customer_lat) : null,
    customer_lng: row.customer_lng !== null && row.customer_lng !== undefined ? Number(row.customer_lng) : null,
    address_pin_verified: Boolean(row.address_pin_verified),
    booking_date: row.booking_date ? String(row.booking_date).slice(0, 10) : null,
    time_slot: row.time_slot || null,
    customer_problem: maskAccidentalPhoneNumbers(row.customer_problem),
    admin_instructions: maskAccidentalPhoneNumbers(row.admin_instructions),
    job_status: String(row.job_status || "NEW"),
    total_amount: Number(row.total || 0),
    payment_status: String(row.payment_status || "Pending"),
    accepted_at: row.accepted_at ? new Date(row.accepted_at).toISOString() : null,
    arrived_at: row.arrived_at ? new Date(row.arrived_at).toISOString() : null,
    selfie_verified_at: row.selfie_verified_at ? new Date(row.selfie_verified_at).toISOString() : null,
    otp_verified_at: row.otp_verified_at ? new Date(row.otp_verified_at).toISOString() : null,
    work_started_at: row.work_started_at ? new Date(row.work_started_at).toISOString() : null,
    work_completed_at: row.work_completed_at ? new Date(row.work_completed_at).toISOString() : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : null,
  };
}
