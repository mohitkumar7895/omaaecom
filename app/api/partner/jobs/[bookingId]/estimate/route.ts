import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

/**
 * ESTIMATE GENERATION FROM CENTRAL WEBSITE RATE CARD (SRS Sections 8 & 13)
 * - Blocked until Job is Open (OTP_VERIFIED or DIAGNOSIS_DONE / rejected estimate revision).
 * - Prices & Labour Charges are fetched strictly from central `rate_cards` and `services` tables.
 * - Partner CANNOT edit or override official unit rates.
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
    const { items, additional_charges, additional_charges_note } = body;

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Select at least one service or spare part from the central rate card." },
        { status: 400 }
      );
    }

    const [bRows]: any = await pool.query(
      `SELECT id, order_id, job_status FROM bookings WHERE id = ? AND assigned_partner_id = ? LIMIT 1`,
      [bId, auth.partner.partnerId]
    );
    if (!bRows?.[0]) {
      return NextResponse.json({ success: false, error: "Job not found" }, { status: 404 });
    }
    if (!["OTP_VERIFIED", "DIAGNOSIS_DONE", "ESTIMATE_SUBMITTED"].includes(bRows[0].job_status)) {
      return NextResponse.json(
        {
          success: false,
          code: "WORKFLOW_GATE_BLOCKED",
          required_state: "OTP_VERIFIED",
          error: "Job must be opened via Admin OTP before generating an estimate.",
        },
        { status: 409 }
      );
    }

    // Resolve every item strictly against Central Rate Card / Services DB tables
    const resolvedItems: {
      item_source: "RATE_CARD" | "SERVICE";
      rate_card_id: number | null;
      service_id: number | null;
      item_name: string;
      quantity: number;
      unit_price: number;
      labour_charge: number;
      line_total: number;
    }[] = [];

    let subtotalServices = 0;
    let subtotalParts = 0;
    let subtotalLabour = 0;

    for (const item of items) {
      const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity || 1))));
      if (item.item_source === "RATE_CARD" && item.rate_card_id) {
        const [rcRows]: any = await pool.query(
          `SELECT id, part_name, price, labour_charges FROM rate_cards WHERE id = ? LIMIT 1`,
          [Number(item.rate_card_id)]
        );
        if (!rcRows?.[0]) {
          return NextResponse.json(
            { success: false, error: `Rate card item #${item.rate_card_id} not found in central database.` },
            { status: 400 }
          );
        }
        const unitPrice = Number(rcRows[0].price || 0);
        const labour = Number(rcRows[0].labour_charges || 0);
        const lineTotal = (unitPrice + labour) * qty;
        subtotalParts += unitPrice * qty;
        subtotalLabour += labour * qty;
        resolvedItems.push({
          item_source: "RATE_CARD",
          rate_card_id: Number(rcRows[0].id),
          service_id: null,
          item_name: rcRows[0].part_name,
          quantity: qty,
          unit_price: unitPrice,
          labour_charge: labour,
          line_total: lineTotal,
        });
      } else if (item.item_source === "SERVICE" && item.service_id) {
        const [sRows]: any = await pool.query(
          `SELECT id, title, selling_price FROM services WHERE id = ? LIMIT 1`,
          [Number(item.service_id)]
        ).catch(async () => {
          return pool.query(`SELECT id, title, price AS selling_price FROM services WHERE id = ? LIMIT 1`, [
            Number(item.service_id),
          ]);
        });
        if (!sRows?.[0]) {
          return NextResponse.json(
            { success: false, error: `Service #${item.service_id} not found in central catalog.` },
            { status: 400 }
          );
        }
        const unitPrice = Number(sRows[0].selling_price || 0);
        const lineTotal = unitPrice * qty;
        subtotalServices += lineTotal;
        resolvedItems.push({
          item_source: "SERVICE",
          rate_card_id: null,
          service_id: Number(sRows[0].id),
          item_name: sRows[0].title,
          quantity: qty,
          unit_price: unitPrice,
          labour_charge: 0,
          line_total: lineTotal,
        });
      } else {
        return NextResponse.json(
          { success: false, error: "Every estimate line must reference a valid Central Rate Card or Service ID." },
          { status: 400 }
        );
      }
    }

    const addCharges = Math.max(0, Number(additional_charges || 0));

    // Read central GST settings if enabled
    const [gstRows]: any = await pool.query(`SELECT gst_rate, cash_gst_enabled FROM gst_settings WHERE id = 1 LIMIT 1`).catch(() => [[]]);
    const gstEnabled = Boolean(gstRows?.[0]?.cash_gst_enabled);
    const gstRate = gstEnabled ? Number(gstRows?.[0]?.gst_rate || 18) : 0;

    const preTax = subtotalServices + subtotalParts + subtotalLabour + addCharges;
    const gstAmount = Math.round(((preTax * gstRate) / 100) * 100) / 100;
    const totalAmount = Math.round((preTax + gstAmount) * 100) / 100;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Mark any older estimate SUPERSEDED
      await conn.query(
        `UPDATE job_estimates SET status = 'SUPERSEDED' WHERE booking_id = ? AND status IN ('DRAFT', 'SUBMITTED', 'REJECTED')`,
        [bId]
      );

      const [[verRow]]: any = await conn.query(
        `SELECT COALESCE(MAX(version_no), 0) AS max_ver FROM job_estimates WHERE booking_id = ?`,
        [bId]
      );
      const versionNo = Number(verRow?.max_ver || 0) + 1;

      const [estIns]: any = await conn.query(
        `INSERT INTO job_estimates (
          booking_id, partner_id, version_no,
          subtotal_services, subtotal_parts, subtotal_labour,
          additional_charges, additional_charges_note, gst_amount, total_amount,
          status, submitted_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', NOW())`,
        [
          bId,
          auth.partner.partnerId,
          versionNo,
          subtotalServices,
          subtotalParts,
          subtotalLabour,
          addCharges,
          additional_charges_note || null,
          gstAmount,
          totalAmount,
        ]
      );
      const estimateId = Number(estIns.insertId);

      for (const line of resolvedItems) {
        await conn.query(
          `INSERT INTO job_estimate_items
           (estimate_id, item_source, rate_card_id, service_id, item_name, quantity, unit_price, labour_charge, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            estimateId,
            line.item_source,
            line.rate_card_id,
            line.service_id,
            line.item_name,
            line.quantity,
            line.unit_price,
            line.labour_charge,
            line.line_total,
          ]
        );
      }

      await conn.query(`UPDATE bookings SET job_status = 'ESTIMATE_SUBMITTED' WHERE id = ?`, [bId]);
      await conn.commit();

      await writeAuditLog({
        actorType: "PARTNER",
        actorId: auth.partner.partnerId,
        action: "ESTIMATE_SUBMITTED",
        entityType: "job_estimate",
        entityId: estimateId,
        newValues: { booking_id: bId, versionNo, totalAmount, itemCount: resolvedItems.length },
        req,
      });

      return NextResponse.json({
        success: true,
        job_status: "ESTIMATE_SUBMITTED",
        message: "Estimate submitted to Super Admin for customer approval. Wait for approval before starting work.",
        estimate: {
          id: estimateId,
          version_no: versionNo,
          subtotal_services: subtotalServices,
          subtotal_parts: subtotalParts,
          subtotal_labour: subtotalLabour,
          additional_charges: addCharges,
          gst_amount: gstAmount,
          total_amount: totalAmount,
          status: "SUBMITTED",
          items: resolvedItems,
        },
      });
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    console.error("[POST estimate]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
