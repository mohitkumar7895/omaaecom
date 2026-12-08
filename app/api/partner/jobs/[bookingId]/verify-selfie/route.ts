import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { getPartnerSystemSettings } from "@/lib/partner/settings";
import { haversineMeters, verifyLiveSelfie } from "@/lib/partner/providers";
import { writeAuditLog } from "@/lib/partner/audit";

/**
 * MANDATORY SELFIE, GPS, FACE MATCH & LIVENESS VERIFICATION (SRS Sections 9 & 10)
 * Step 1: Partner arrives at customer location.
 * Step 2: Live Camera capture only (gallery strictly rejected).
 * Step 3: GPS distance <= Admin-configured radius.
 * Step 4: Face Matching against registered partner profile photo + Liveness Detection.
 * Step 5: Unlocks OTP request ONLY when all checks pass.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ bookingId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { bookingId } = await context.params;
  const bId = Number(bookingId);

  try {
    const body = await req.json();
    const {
      selfie_image,
      capture_source,
      captured_lat,
      captured_lng,
      liveness_challenge_passed,
    } = body;

    if (capture_source !== "LIVE_CAMERA") {
      return NextResponse.json(
        {
          success: false,
          code: "GALLERY_UPLOAD_FORBIDDEN",
          error: "Gallery uploads are not allowed. Please capture a live selfie using the app camera.",
        },
        { status: 400 }
      );
    }

    const lat = Number(captured_lat);
    const lng = Number(captured_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { success: false, error: "Valid GPS latitude and longitude are required for selfie verification." },
        { status: 400 }
      );
    }

    const [rows]: any = await pool.query(
      `SELECT id, job_status, customer_lat, customer_lng FROM bookings
       WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
      [bId, auth.partner.partnerId]
    );
    if (!rows?.[0]) {
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }
    const booking = rows[0];

    if (!["ACCEPTED", "ON_THE_WAY", "ARRIVED", "SELFIE_VERIFIED"].includes(booking.job_status)) {
      return NextResponse.json(
        { success: false, code: "WORKFLOW_GATE_BLOCKED", error: `Selfie verification not allowed in state ${booking.job_status}` },
        { status: 409 }
      );
    }

    const settings = await getPartnerSystemSettings();
    const custLat = booking.customer_lat !== null ? Number(booking.customer_lat) : lat;
    const custLng = booking.customer_lng !== null ? Number(booking.customer_lng) : lng;
    const distanceMeters = haversineMeters(lat, lng, custLat, custLng);
    const allowedRadius = settings.gps_verification_radius_m;
    const gpsVerified = distanceMeters <= allowedRadius;

    const faceRes = await verifyLiveSelfie({
      liveImage: String(selfie_image || ""),
      referencePhotoUrl: auth.partner.profilePhotoUrl,
      captureSource: String(capture_source),
      livenessChallengePassed: liveness_challenge_passed,
    });

    let failureReason: string | null = null;
    if (!gpsVerified) {
      failureReason = `Partner is ${Math.round(distanceMeters)}m away from customer pin (allowed radius: ${allowedRadius}m).`;
    } else if (!faceRes.faceMatched || !faceRes.livenessPassed) {
      failureReason = faceRes.failureReason || "Face matching or liveness verification failed.";
    }

    const passed = gpsVerified && faceRes.faceMatched && faceRes.livenessPassed;

    await pool.query(
      `INSERT INTO job_selfie_verifications (
        booking_id, partner_id, selfie_image_url, capture_source,
        captured_lat, captured_lng, customer_lat, customer_lng,
        distance_meters, allowed_radius_meters, gps_verified,
        face_match_score, face_matched, liveness_score, liveness_passed,
        provider_name, provider_raw_json, status, failure_reason
      ) VALUES (?, ?, ?, 'LIVE_CAMERA', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        bId,
        auth.partner.partnerId,
        String(selfie_image || "").slice(0, 100000),
        lat,
        lng,
        custLat,
        custLng,
        distanceMeters,
        allowedRadius,
        gpsVerified ? 1 : 0,
        faceRes.faceMatchScore,
        faceRes.faceMatched ? 1 : 0,
        faceRes.livenessScore,
        faceRes.livenessPassed ? 1 : 0,
        faceRes.provider,
        JSON.stringify(faceRes.raw),
        passed ? "PASSED" : "FAILED",
        failureReason,
      ]
    );

    if (passed) {
      await pool.query(
        `UPDATE bookings
         SET job_status = 'SELFIE_VERIFIED',
             arrived_at = COALESCE(arrived_at, NOW()),
             selfie_verified_at = NOW()
         WHERE id = ?`,
        [bId]
      );
    }

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: passed ? "SELFIE_VERIFIED_PASSED" : "SELFIE_VERIFIED_FAILED",
      entityType: "booking",
      entityId: bId,
      newValues: {
        distanceMeters,
        allowedRadius,
        gpsVerified,
        faceMatchScore: faceRes.faceMatchScore,
        livenessScore: faceRes.livenessScore,
        failureReason,
      },
      req,
    });

    if (!passed) {
      return NextResponse.json(
        {
          success: false,
          code: "SELFIE_VERIFICATION_FAILED",
          error: failureReason,
          verification: {
            gps_verified: gpsVerified,
            distance_meters: distanceMeters,
            allowed_radius_meters: allowedRadius,
            face_matched: faceRes.faceMatched,
            face_match_score: faceRes.faceMatchScore,
            liveness_passed: faceRes.livenessPassed,
            liveness_score: faceRes.livenessScore,
          },
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      job_status: "SELFIE_VERIFIED",
      message: "Live selfie, GPS, face match, and liveness verified! You may now request Admin OTP.",
      verification: {
        gps_verified: true,
        distance_meters: distanceMeters,
        allowed_radius_meters: allowedRadius,
        face_matched: true,
        face_match_score: faceRes.faceMatchScore,
        liveness_passed: true,
        liveness_score: faceRes.livenessScore,
      },
    });
  } catch (error: any) {
    console.error("[POST verify-selfie]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
