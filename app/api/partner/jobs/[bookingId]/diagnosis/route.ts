import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

const ALLOWED_STATES = [
  "OTP_VERIFIED",
  "DIAGNOSIS_DONE",
  "ESTIMATE_SUBMITTED",
  "ESTIMATE_APPROVED",
  "WORK_IN_PROGRESS",
];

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
    const { diagnosis_notes, service_details, work_notes, media } = body;

    const [bRows]: any = await pool.query(
      `SELECT id, job_status FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
      [bId, auth.partner.partnerId]
    );
    if (!bRows?.[0]) {
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }
    if (!ALLOWED_STATES.includes(bRows[0].job_status)) {
      return NextResponse.json(
        {
          success: false,
          code: "WORKFLOW_GATE_BLOCKED",
          required_state: "OTP_VERIFIED",
          error: "Job must be opened with Admin OTP before recording diagnosis or uploading photos.",
        },
        { status: 409 }
      );
    }

    if (diagnosis_notes) {
      await pool.query(
        `INSERT INTO job_diagnoses (booking_id, partner_id, diagnosis_notes, service_details, work_notes)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           diagnosis_notes = VALUES(diagnosis_notes),
           service_details = COALESCE(VALUES(service_details), service_details),
           work_notes = COALESCE(VALUES(work_notes), work_notes)`,
        [bId, auth.partner.partnerId, diagnosis_notes, service_details || null, work_notes || null]
      );
    }

    if (Array.isArray(media) && media.length > 0) {
      for (const m of media) {
        if (m?.media_type && m?.file_url) {
          await pool.query(
            `INSERT INTO job_media (booking_id, partner_id, media_type, file_url, caption)
             VALUES (?, ?, ?, ?, ?)`,
            [bId, auth.partner.partnerId, m.media_type, m.file_url, m.caption || null]
          );
        }
      }
    }

    if (bRows[0].job_status === "OTP_VERIFIED") {
      await pool.query(`UPDATE bookings SET job_status = 'DIAGNOSIS_DONE' WHERE id = ?`, [bId]);
    }

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: "JOB_DIAGNOSIS_UPDATED",
      entityType: "booking",
      entityId: bId,
      newValues: { hasDiagnosis: Boolean(diagnosis_notes), mediaCount: Array.isArray(media) ? media.length : 0 },
      req,
    });

    return NextResponse.json({
      success: true,
      job_status: bRows[0].job_status === "OTP_VERIFIED" ? "DIAGNOSIS_DONE" : bRows[0].job_status,
      message: "Diagnosis and service photos saved.",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
