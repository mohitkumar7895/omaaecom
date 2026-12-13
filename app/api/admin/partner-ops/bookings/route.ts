import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import { dispatchLeadWave } from "@/lib/partner/dispatch";
import { geocodeAddress } from "@/lib/partner/providers";
import { getPartnerSystemSettings } from "@/lib/partner/settings";
import { writeAuditLog } from "@/lib/partner/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const [bookings]: any = await pool.query(`
      SELECT b.*,
        p.full_name AS partner_name,
        p.partner_code,
        p.mobile AS partner_mobile,
        (SELECT otp_display_admin FROM job_otps jo WHERE jo.booking_id = b.id AND jo.is_used = 0 AND jo.expires_at > NOW() ORDER BY jo.id DESC LIMIT 1) AS active_otp,
        (SELECT expires_at FROM job_otps jo WHERE jo.booking_id = b.id AND jo.is_used = 0 AND jo.expires_at > NOW() ORDER BY jo.id DESC LIMIT 1) AS active_otp_expires_at,
        (SELECT COUNT(*) FROM lead_dispatches ld WHERE ld.booking_id = b.id AND ld.status = 'PENDING') AS pending_dispatches
      FROM bookings b
      LEFT JOIN partners p ON p.id = b.assigned_partner_id
      ORDER BY b.id DESC LIMIT 100
    `);

    const [categories]: any = await pool.query(`SELECT id, title FROM categories ORDER BY id ASC`);
    return NextResponse.json({ success: true, bookings: bookings || [], categories: categories || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

/**
 * CREATE MANUAL PHONE BOOKING (Google Business Profile Phone Booking - SRS Section 1)
 */
export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const {
      customer_name,
      mobile,
      address,
      category_id,
      category_title,
      booking_date,
      time_slot,
      customer_problem,
      admin_instructions,
      customer_lat,
      customer_lng,
      auto_dispatch,
      manual_partner_id,
      hub_area,
    } = body;

    if (!customer_name || !mobile || !address) {
      return NextResponse.json(
        { success: false, error: "Customer name, mobile, and address are required." },
        { status: 400 }
      );
    }

    let resolvedCategoryTitle = category_title || "Service";
    if (category_id && !category_title) {
      const [cRows]: any = await pool.query(`SELECT title FROM categories WHERE id = ? LIMIT 1`, [
        Number(category_id),
      ]);
      if (cRows?.[0]?.title) resolvedCategoryTitle = cRows[0].title;
    }

    let lat = Number.isFinite(Number(customer_lat)) && customer_lat !== "" && customer_lat !== null ? Number(customer_lat) : null;
    let lng = Number.isFinite(Number(customer_lng)) && customer_lng !== "" && customer_lng !== null ? Number(customer_lng) : null;
    if (lat === null || lng === null) {
      const geo = await geocodeAddress(address);
      lat = geo.lat;
      lng = geo.lng;
    }

    const orderId = String(Math.floor(10000 + Math.random() * 89999));
    const dateVal = booking_date || new Date().toISOString().slice(0, 10);
    const slotVal = time_slot || "Afternoon (12:00 PM - 4:00 PM)";

    const [ins]: any = await pool.query(
      `INSERT INTO bookings (
        order_id, type, booking_source, category_id, customer_name, mobile, address,
        category, services, booking_date, time_slot, total, payment_method, payment_status,
        working_status, job_status, customer_problem, admin_instructions,
        customer_lat, customer_lng, address_pin_verified, created_by_admin_id, created_at
      ) VALUES (?, 'Normal Service', 'PHONE_ADMIN', ?, ?, ?, ?, ?, '[]', ?, ?, 0, 'Cash', 'Pending', 'Pendi', 'NEW', ?, ?, ?, ?, 1, ?, NOW())`,
      [
        orderId,
        category_id ? Number(category_id) : null,
        customer_name,
        String(mobile).replace(/\D/g, "").slice(-10),
        address,
        resolvedCategoryTitle,
        dateVal,
        slotVal,
        customer_problem || null,
        admin_instructions || null,
        lat,
        lng,
        auth.admin.adminId,
      ]
    );

    const bookingId = Number(ins.insertId);
    let dispatchResult = null;
    if (manual_partner_id) {
      dispatchResult = await dispatchLeadWave(bookingId, {
        manualPartnerId: Number(manual_partner_id),
        adminId: auth.admin.adminId,
      });
    } else if (auto_dispatch !== false) {
      dispatchResult = await dispatchLeadWave(bookingId, {
        hubArea: hub_area ? String(hub_area).trim() : undefined,
        adminId: auth.admin.adminId,
      });
    }

    await writeAuditLog({
      actorType: "SUPER_ADMIN",
      actorId: auth.admin.adminId,
      action: "ADMIN_PHONE_BOOKING_CREATED",
      entityType: "booking",
      entityId: bookingId,
      newValues: { orderId, category_id, resolvedCategoryTitle, dispatchResult },
      req,
    });

    return NextResponse.json(
      { success: true, booking_id: bookingId, order_id: orderId, dispatch: dispatchResult },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

/**
 * ADMIN BOOKING ACTIONS:
 * - FIX_GPS_PIN: Correct customer address GPS pin
 * - DISPATCH_AUTO / DISPATCH_MANUAL: Trigger lead dispatch or manual partner assignment
 * - GENERATE_JOB_OTP: Generate one-time Job OTP (strictly ONLY after SELFIE_VERIFIED!)
 */
export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const { action, booking_id } = body;
    const bId = Number(booking_id);
    if (!Number.isFinite(bId) || bId <= 0) {
      return NextResponse.json({ success: false, error: "Valid booking_id is required" }, { status: 400 });
    }

    if (action === "FIX_GPS_PIN") {
      const lat = Number(body.customer_lat);
      const lng = Number(body.customer_lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return NextResponse.json({ success: false, error: "Valid lat and lng required" }, { status: 400 });
      }
      await pool.query(
        `UPDATE bookings SET customer_lat = ?, customer_lng = ?, address_pin_verified = 1 WHERE id = ?`,
        [lat, lng, bId]
      );
      await writeAuditLog({
        actorType: "SUPER_ADMIN",
        actorId: auth.admin.adminId,
        action: "ADMIN_GPS_PIN_UPDATED",
        entityType: "booking",
        entityId: bId,
        newValues: { lat, lng },
        req,
      });
      return NextResponse.json({ success: true, message: "Customer GPS pin corrected." });
    }

    if (action === "DISPATCH_AUTO" || action === "DISPATCH_MANUAL") {
      const result = await dispatchLeadWave(bId, {
        manualPartnerId: action === "DISPATCH_MANUAL" ? Number(body.partner_id) : undefined,
        adminId: auth.admin.adminId,
      });
      return NextResponse.json({ success: true, dispatch: result });
    }

    if (action === "GENERATE_JOB_OTP") {
      const [rows]: any = await pool.query(
        `SELECT id, assigned_partner_id, job_status FROM bookings WHERE id = ? LIMIT 1`,
        [bId]
      );
      if (!rows?.[0]) {
        return NextResponse.json({ success: false, error: "Booking not found" }, { status: 404 });
      }
      if (rows[0].job_status !== "SELFIE_VERIFIED") {
        return NextResponse.json(
          {
            success: false,
            code: "WORKFLOW_GATE_BLOCKED",
            error: "Admin OTP cannot be generated until Partner completes Live Selfie, GPS & Face Verification.",
          },
          { status: 409 }
        );
      }

      const settings = await getPartnerSystemSettings();
      const otpPlain = String(Math.floor(100000 + Math.random() * 900000));
      const otpHash = await bcrypt.hash(otpPlain, 10);
      const expiresDate = new Date(Date.now() + settings.otp_expiry_minutes * 60 * 1000);
      const expiresSql = expiresDate.toISOString().slice(0, 19).replace("T", " ");

      // Invalidate any previous unused OTPs for this booking
      await pool.query(`UPDATE job_otps SET is_used = 1 WHERE booking_id = ? AND is_used = 0`, [bId]);

      await pool.query(
        `INSERT INTO job_otps (booking_id, partner_id, otp_hash, otp_display_admin, generated_by_admin_id, expires_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [bId, rows[0].assigned_partner_id, otpHash, otpPlain, auth.admin.adminId, expiresSql]
      );

      await writeAuditLog({
        actorType: "SUPER_ADMIN",
        actorId: auth.admin.adminId,
        action: "ADMIN_JOB_OTP_GENERATED",
        entityType: "booking",
        entityId: bId,
        newValues: { partner_id: rows[0].assigned_partner_id, expires_at: expiresDate.toISOString() },
        req,
      });

      return NextResponse.json({
        success: true,
        otp: otpPlain,
        expires_at: expiresDate.toISOString(),
        message: "One-time Job OTP generated. Share this OTP verbally with the Partner.",
      });
    }

    return NextResponse.json({ success: false, error: "Unsupported action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
