import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { applyWalletTransaction, calculateCommission } from "@/lib/partner/finance";
import { getPartnerSystemSettings } from "@/lib/partner/settings";
import { createPartnerNotification, writeAuditLog } from "@/lib/partner/audit";

/**
 * WORK COMPLETION (SRS Sections 14, 15B, 18, 19)
 * 1. Saves After-Service Photos & Completion Notes.
 * 2. Generates Final Invoice from Approved Estimate.
 * 3. Calculates & Deducts Service Completion Commission from Partner Wallet.
 * 4. Auto-activates Repair/Service Warranty (default 45d) & Spare Parts Warranty (default 90d).
 * 5. Unlocks Payment Recording & OMAA Company Google Review QR.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ bookingId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { bookingId } = await context.params;
  const bId = Number(bookingId);
  const body = await req.json().catch(() => ({}));
  const { completion_notes, after_photos } = body;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [bRows]: any = await conn.query(
      `SELECT * FROM bookings WHERE id = ? AND assigned_partner_id = ? FOR UPDATE`,
      [bId, auth.partner.partnerId]
    );
    if (!bRows?.[0]) {
      await conn.rollback();
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }
    const booking = bRows[0];

    if (booking.job_status !== "WORK_IN_PROGRESS") {
      await conn.rollback();
      return NextResponse.json(
        {
          success: false,
          code: "WORKFLOW_GATE_BLOCKED",
          required_state: "WORK_IN_PROGRESS",
          error: `Job must be in WORK_IN_PROGRESS before completion (current: ${booking.job_status}).`,
        },
        { status: 409 }
      );
    }

    // Save after-service photos
    if (Array.isArray(after_photos) && after_photos.length > 0) {
      for (const p of after_photos) {
        const url = typeof p === "string" ? p : p?.file_url;
        if (url) {
          await conn.query(
            `INSERT INTO job_media (booking_id, partner_id, media_type, file_url, caption)
             VALUES (?, ?, 'AFTER_PHOTO', ?, ?)`,
            [bId, auth.partner.partnerId, url, typeof p === "object" ? p.caption || null : null]
          );
        }
      }
    }

    if (completion_notes) {
      await conn.query(
        `INSERT INTO job_diagnoses (booking_id, partner_id, diagnosis_notes, completion_notes)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE completion_notes = VALUES(completion_notes)`,
        [bId, auth.partner.partnerId, "Completed service", completion_notes]
      );
    }

    // Fetch approved estimate
    const [estRows]: any = await conn.query(
      `SELECT * FROM job_estimates WHERE booking_id = ? AND status = 'APPROVED' ORDER BY id DESC LIMIT 1`,
      [bId]
    );
    if (!estRows?.[0]) {
      await conn.rollback();
      return NextResponse.json(
        { success: false, error: "Approved estimate not found for this job." },
        { status: 409 }
      );
    }
    const estimate = estRows[0];

    const [estItems]: any = await conn.query(
      `SELECT * FROM job_estimate_items WHERE estimate_id = ?`,
      [estimate.id]
    );

    const subtotal =
      Number(estimate.subtotal_services || 0) +
      Number(estimate.subtotal_parts || 0) +
      Number(estimate.subtotal_labour || 0) +
      Number(estimate.additional_charges || 0);
    const gstAmount = Number(estimate.gst_amount || 0);
    const finalTotal = Number(estimate.total_amount || 0);
    const gstRate = subtotal > 0 ? Math.round((gstAmount / subtotal) * 10000) / 100 : 0;

    // Create Final Invoice
    const invoiceNumber = `OMAA-INV-${booking.order_id}-${Date.now().toString().slice(-4)}`;
    const [invIns]: any = await conn.query(
      `INSERT INTO job_invoices
       (invoice_number, booking_id, partner_id, estimate_id, subtotal, gst_rate, gst_amount, total_amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoiceNumber, bId, auth.partner.partnerId, estimate.id, subtotal, gstRate, gstAmount, finalTotal]
    );
    const invoiceId = Number(invIns.insertId);

    // Calculate & Deduct Service Completion Commission
    const commission = await calculateCommission(conn, {
      categoryId: booking.category_id ? Number(booking.category_id) : null,
      stage: "JOB_COMPLETION",
      baseAmount: finalTotal,
    });

    let walletAfter = auth.partner.walletBalance;
    if (commission.amount > 0) {
      const wRes = await applyWalletTransaction(conn, {
        partnerId: auth.partner.partnerId,
        bookingId: bId,
        txnType: "COMPLETION_COMMISSION",
        direction: "DEBIT",
        amount: commission.amount,
        description: `Service completion commission for Invoice ${invoiceNumber}`,
        ruleSnapshot: commission.rule,
        referenceId: invoiceNumber,
        enforceBalancePolicy: false, // Allow deduction on completion; low-balance alert triggers automatically
      });
      walletAfter = wRes.balanceAfter;
    }

    // Auto-activate Warranties (45d Service + 90d Spare Parts, Admin-configurable)
    const settings = await getPartnerSystemSettings();
    const todaySql = new Date().toISOString().slice(0, 10);
    const addDaysSql = (days: number) => {
      const d = new Date();
      d.setDate(d.getDate() + days);
      return d.toISOString().slice(0, 10);
    };

    const serviceDays = settings.default_service_warranty_days;
    await conn.query(
      `INSERT INTO warranties
       (customer_name, customer_phone, order_id, booking_id, partner_id, warranty_type, item_description, issued_date, expiry_date, days_valid, status)
       VALUES (?, ?, ?, ?, ?, 'SERVICE', ?, ?, ?, ?, 'ACTIVE')`,
      [
        booking.customer_name,
        booking.mobile || "",
        booking.order_id,
        bId,
        auth.partner.partnerId,
        `${booking.category || "Service"} Repair Warranty`,
        todaySql,
        addDaysSql(serviceDays),
        serviceDays,
      ]
    );

    const sparePartItems = (estItems || []).filter((i: any) => i.item_source === "RATE_CARD");
    const partsDays = settings.default_parts_warranty_days;
    if (sparePartItems.length > 0) {
      const partNames = sparePartItems.map((i: any) => i.item_name).join(", ").slice(0, 240);
      await conn.query(
        `INSERT INTO warranties
         (customer_name, customer_phone, order_id, booking_id, partner_id, warranty_type, item_description, issued_date, expiry_date, days_valid, status)
         VALUES (?, ?, ?, ?, ?, 'SPARE_PART', ?, ?, ?, ?, 'ACTIVE')`,
        [
          booking.customer_name,
          booking.mobile || "",
          booking.order_id,
          bId,
          auth.partner.partnerId,
          partNames,
          todaySql,
          addDaysSql(partsDays),
          partsDays,
        ]
      );
    }

    // Update booking status + sync legacy working_status & total
    await conn.query(
      `UPDATE bookings
       SET job_status = 'WORK_COMPLETED',
           working_status = 'Completed',
           total = ?,
           work_completed_at = NOW()
       WHERE id = ?`,
      [Math.round(finalTotal), bId]
    );

    await conn.commit();

    await createPartnerNotification({
      partnerId: auth.partner.partnerId,
      bookingId: bId,
      category: "WORK_COMPLETION",
      title: `Work Completed • Invoice ${invoiceNumber}`,
      body: `Final Invoice ₹${finalTotal.toFixed(2)}. Completion commission ₹${commission.amount.toFixed(2)} deducted. Collect customer payment and show OMAA Review QR.`,
      data: { invoice_number: invoiceNumber, total: finalTotal, commission: commission.amount },
    });

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: "WORK_COMPLETED",
      entityType: "booking",
      entityId: bId,
      newValues: {
        invoiceId,
        invoiceNumber,
        finalTotal,
        completionCommission: commission.amount,
        walletAfter,
        serviceWarrantyDays: serviceDays,
        sparePartsWarrantyDays: sparePartItems.length > 0 ? partsDays : 0,
      },
      req,
    });

    return NextResponse.json({
      success: true,
      job_status: "WORK_COMPLETED",
      invoice: {
        id: invoiceId,
        invoice_number: invoiceNumber,
        subtotal,
        gst_amount: gstAmount,
        total_amount: finalTotal,
      },
      completion_commission_deducted: commission.amount,
      wallet_balance: walletAfter,
      warranties_activated: {
        service_days: serviceDays,
        spare_parts_days: sparePartItems.length > 0 ? partsDays : 0,
      },
    });
  } catch (error: any) {
    await conn.rollback().catch(() => {});
    console.error("[POST complete-work]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  } finally {
    conn.release();
  }
}
