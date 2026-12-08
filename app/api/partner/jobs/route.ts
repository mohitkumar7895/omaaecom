import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { toPartnerBookingDTO } from "@/lib/partner/privacy";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  try {
    const tab = (req.nextUrl.searchParams.get("tab") || "my").toLowerCase();
    let where = "assigned_partner_id = ?";
    if (tab === "pending") {
      where += " AND job_status IN ('ACCEPTED','ON_THE_WAY','ARRIVED','SELFIE_VERIFIED','OTP_VERIFIED','DIAGNOSIS_DONE','ESTIMATE_SUBMITTED','ESTIMATE_APPROVED','WORK_IN_PROGRESS')";
    } else if (tab === "completed") {
      where += " AND job_status IN ('WORK_COMPLETED','PAYMENT_RECORDED','CLOSED')";
    } else if (tab === "cancelled") {
      where += " AND job_status = 'CANCELLED'";
    } else if (tab === "today") {
      where += " AND DATE(booking_date) = CURDATE() AND job_status != 'CANCELLED'";
    }

    const [rows]: any = await pool.query(
      `SELECT * FROM bookings WHERE ${where} ORDER BY id DESC LIMIT 100`,
      [auth.partner.partnerId]
    );

    return NextResponse.json({
      success: true,
      tab,
      jobs: (rows || []).map(toPartnerBookingDTO),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
