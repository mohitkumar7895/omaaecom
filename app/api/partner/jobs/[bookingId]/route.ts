import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { toPartnerBookingDTO } from "@/lib/partner/privacy";
import { getPartnerSystemSettings } from "@/lib/partner/settings";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ bookingId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { bookingId } = await context.params;
  const bId = Number(bookingId);

  try {
    const [bRows]: any = await pool.query(
      `SELECT * FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
      [bId, auth.partner.partnerId]
    );
    if (!bRows || bRows.length === 0) {
      return NextResponse.json({ success: false, error: "Job not found or not assigned to you" }, { status: 404 });
    }

    const [selfies]: any = await pool.query(
      `SELECT id, distance_meters, allowed_radius_meters, gps_verified, face_match_score, face_matched,
              liveness_score, liveness_passed, status, failure_reason, captured_at
       FROM job_selfie_verifications WHERE booking_id = ? ORDER BY id DESC LIMIT 5`,
      [bId]
    );
    const [diagnoses]: any = await pool.query(
      `SELECT * FROM job_diagnoses WHERE booking_id = ? LIMIT 1`,
      [bId]
    );
    const [media]: any = await pool.query(
      `SELECT id, media_type, file_url, caption, uploaded_at FROM job_media WHERE booking_id = ? ORDER BY id ASC`,
      [bId]
    );
    const [estimates]: any = await pool.query(
      `SELECT * FROM job_estimates WHERE booking_id = ? ORDER BY version_no DESC LIMIT 1`,
      [bId]
    );
    let estimateItems: any[] = [];
    if (estimates?.[0]) {
      const [items]: any = await pool.query(
        `SELECT * FROM job_estimate_items WHERE estimate_id = ? ORDER BY id ASC`,
        [estimates[0].id]
      );
      estimateItems = items || [];
    }
    const [invoices]: any = await pool.query(
      `SELECT * FROM job_invoices WHERE booking_id = ? LIMIT 1`,
      [bId]
    );
    const [payments]: any = await pool.query(
      `SELECT * FROM job_payments WHERE booking_id = ? ORDER BY id DESC LIMIT 1`,
      [bId]
    );
    const [warranties]: any = await pool.query(
      `SELECT id, warranty_type, item_description, issued_date, expiry_date, days_valid, status
       FROM warranties WHERE booking_id = ?`,
      [bId]
    );
    const settings = await getPartnerSystemSettings();

    return NextResponse.json({
      success: true,
      job: toPartnerBookingDTO(bRows[0]),
      gps_verification_radius_m: settings.gps_verification_radius_m,
      selfie_verifications: selfies || [],
      diagnosis: diagnoses?.[0] || null,
      media: media || [],
      estimate: estimates?.[0] ? { ...estimates[0], items: estimateItems } : null,
      invoice: invoices?.[0] || null,
      payment: payments?.[0] || null,
      warranties: warranties || [],
      review_qr: {
        qr_url: settings.google_review_qr_url,
        page_url: settings.google_review_page_url,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
