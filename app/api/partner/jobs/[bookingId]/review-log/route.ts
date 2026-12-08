import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

/**
 * COMPANY RATING & GOOGLE REVIEW QR LOG (SRS Section 18)
 * Official OMAA Company review (NOT personal partner Google review).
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
    const { customer_rating, customer_feedback, google_review_opened } = await req.json().catch(() => ({}));

    const [bRows]: any = await pool.query(
      `SELECT id, job_status FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
      [bId, auth.partner.partnerId]
    );
    if (!bRows?.[0]) {
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }

    await pool.query(
      `INSERT INTO company_review_logs (booking_id, partner_id, customer_rating, customer_feedback, google_review_opened)
       VALUES (?, ?, ?, ?, ?)`,
      [
        bId,
        auth.partner.partnerId,
        customer_rating ? Math.min(5, Math.max(1, Number(customer_rating))) : null,
        customer_feedback || null,
        google_review_opened ? 1 : 0,
      ]
    );

    if (["WORK_COMPLETED", "PAYMENT_RECORDED"].includes(bRows[0].job_status)) {
      await pool.query(`UPDATE bookings SET job_status = 'CLOSED' WHERE id = ?`, [bId]);
    }

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: "COMPANY_REVIEW_QR_LOGGED",
      entityType: "booking",
      entityId: bId,
      newValues: { customer_rating, google_review_opened: Boolean(google_review_opened) },
      req,
    });

    return NextResponse.json({
      success: true,
      job_status: "CLOSED",
      message: "OMAA Company review feedback recorded. Job closed!",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
