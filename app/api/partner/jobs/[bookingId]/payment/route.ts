import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

/**
 * CUSTOMER-TO-PARTNER PAYMENT RECORDING (SRS Section 17)
 * Payment Modes: CASH | UPI | BANK_TRANSFER
 * Admin verifies payment status from Super Admin Panel.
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
    const { payment_mode, amount, transaction_ref, proof_image_url } = await req.json();
    const mode = String(payment_mode || "").toUpperCase();
    if (!["CASH", "UPI", "BANK_TRANSFER"].includes(mode)) {
      return NextResponse.json(
        { success: false, error: "payment_mode must be CASH, UPI, or BANK_TRANSFER." },
        { status: 400 }
      );
    }

    const [bRows]: any = await pool.query(
      `SELECT id, job_status FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
      [bId, auth.partner.partnerId]
    );
    if (!bRows?.[0]) {
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }
    if (!["WORK_COMPLETED", "PAYMENT_RECORDED"].includes(bRows[0].job_status)) {
      return NextResponse.json(
        { success: false, code: "WORKFLOW_GATE_BLOCKED", error: "Complete the work before recording customer payment." },
        { status: 409 }
      );
    }

    const [invRows]: any = await pool.query(`SELECT id, total_amount FROM job_invoices WHERE booking_id = ? LIMIT 1`, [
      bId,
    ]);
    if (!invRows?.[0]) {
      return NextResponse.json({ success: false, error: "Invoice not found for this job." }, { status: 404 });
    }

    const paidAmount = Number(amount || invRows[0].total_amount);

    const [ins]: any = await pool.query(
      `INSERT INTO job_payments
       (booking_id, invoice_id, partner_id, amount, payment_mode, transaction_ref, proof_image_url, admin_verification_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING')`,
      [bId, invRows[0].id, auth.partner.partnerId, paidAmount, mode, transaction_ref || null, proof_image_url || null]
    );

    await pool.query(
      `UPDATE bookings SET job_status = 'PAYMENT_RECORDED', payment_method = ?, payment_status = 'Completed' WHERE id = ?`,
      [mode, bId]
    );

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: "CUSTOMER_PAYMENT_RECORDED",
      entityType: "job_payment",
      entityId: ins.insertId,
      newValues: { booking_id: bId, payment_mode: mode, amount: paidAmount, transaction_ref },
      req,
    });

    return NextResponse.json({
      success: true,
      job_status: "PAYMENT_RECORDED",
      payment_id: ins.insertId,
      message: "Customer payment recorded. Please show the OMAA Company Google Review QR to close the job.",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
