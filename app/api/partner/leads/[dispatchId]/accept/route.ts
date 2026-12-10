import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { applyWalletTransaction, calculateCommission } from "@/lib/partner/finance";
import { createPartnerNotification, writeAuditLog } from "@/lib/partner/audit";
import { toPartnerBookingDTO } from "@/lib/partner/privacy";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ dispatchId: string }> }
) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const { dispatchId } = await context.params;
  const dispId = Number(dispatchId);
  if (!Number.isFinite(dispId) || dispId <= 0) {
    return NextResponse.json({ success: false, error: "Invalid dispatch ID" }, { status: 400 });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [dispRows]: any = await conn.query(
      `SELECT *, TIMESTAMPDIFF(SECOND, NOW(), expires_at) AS seconds_left
       FROM lead_dispatches WHERE id = ? AND partner_id = ? FOR UPDATE`,
      [dispId, auth.partner.partnerId]
    );
    if (!dispRows || dispRows.length === 0) {
      await conn.rollback();
      return NextResponse.json({ success: false, error: "Lead dispatch not found" }, { status: 404 });
    }
    const dispatch = dispRows[0];

    if (dispatch.status !== "PENDING") {
      await conn.rollback();
      return NextResponse.json(
        { success: false, code: "LEAD_UNAVAILABLE", error: `Lead is no longer available (${dispatch.status}).` },
        { status: 409 }
      );
    }

    if (Number(dispatch.seconds_left || 0) <= 0) {
      await conn.query(`UPDATE lead_dispatches SET status = 'TIMEOUT', responded_at = NOW() WHERE id = ?`, [dispId]);
      await conn.commit();
      return NextResponse.json(
        { success: false, error: "Lead acceptance timer expired." },
        { status: 410 }
      );
    }

    // Lock booking row to guarantee only ONE partner gets assigned
    const [bRows]: any = await conn.query(`SELECT * FROM bookings WHERE id = ? FOR UPDATE`, [
      dispatch.booking_id,
    ]);
    if (!bRows || bRows.length === 0) {
      await conn.rollback();
      return NextResponse.json({ success: false, error: "Booking not found" }, { status: 404 });
    }
    const booking = bRows[0];

    if (booking.assigned_partner_id) {
      await conn.query(
        `UPDATE lead_dispatches SET status = 'EXPIRED_TAKEN', responded_at = NOW() WHERE id = ?`,
        [dispId]
      );
      await conn.commit();
      return NextResponse.json(
        { success: false, error: "This lead has already been accepted by another partner." },
        { status: 409 }
      );
    }

    // Calculate & deduct Lead Acceptance Commission from Partner Wallet
    const commission = await calculateCommission(conn, {
      categoryId: booking.category_id ? Number(booking.category_id) : null,
      stage: "LEAD_ACCEPTANCE",
      baseAmount: Number(booking.total || 0),
    });

    let walletResult = { balanceBefore: auth.partner.walletBalance, balanceAfter: auth.partner.walletBalance, lowBalanceTriggered: false };
    if (commission.amount > 0) {
      walletResult = await applyWalletTransaction(conn, {
        partnerId: auth.partner.partnerId,
        bookingId: Number(booking.id),
        txnType: "ACCEPTANCE_COMMISSION",
        direction: "DEBIT",
        amount: commission.amount,
        description: `Lead acceptance commission for Order #${booking.order_id}`,
        ruleSnapshot: commission.rule,
        referenceId: `LEAD-ACC-${booking.id}`,
        enforceBalancePolicy: true,
      });
    }

    // Assign booking exclusively to this partner
    await conn.query(
      `UPDATE bookings
       SET assigned_partner_id = ?, job_status = 'ACCEPTED', accepted_at = NOW()
       WHERE id = ?`,
      [auth.partner.partnerId, booking.id]
    );

    // Mark this dispatch ACCEPTED and expire all sibling dispatches for the same booking
    await conn.query(
      `UPDATE lead_dispatches SET status = 'ACCEPTED', responded_at = NOW() WHERE id = ?`,
      [dispId]
    );
    await conn.query(
      `UPDATE lead_dispatches SET status = 'EXPIRED_TAKEN', responded_at = NOW()
       WHERE booking_id = ? AND id != ? AND status = 'PENDING'`,
      [booking.id, dispId]
    );

    await conn.commit();

    await createPartnerNotification({
      partnerId: auth.partner.partnerId,
      bookingId: Number(booking.id),
      category: "BOOKING_ACCEPTED",
      title: `Booking #${booking.order_id} Accepted`,
      body: `Lead assigned to you. Acceptance commission ₹${commission.amount.toFixed(2)} deducted. Navigate to customer location.`,
      data: { booking_id: booking.id, commission: commission.amount },
    });

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: "LEAD_ACCEPTED",
      entityType: "booking",
      entityId: booking.id,
      newValues: {
        dispatch_id: dispId,
        acceptance_commission: commission.amount,
        wallet_balance_after: walletResult.balanceAfter,
      },
      req,
    });

    return NextResponse.json({
      success: true,
      message: "Lead accepted successfully!",
      acceptance_commission_deducted: commission.amount,
      wallet_balance: walletResult.balanceAfter,
      booking: toPartnerBookingDTO({
        ...booking,
        assigned_partner_id: auth.partner.partnerId,
        job_status: "ACCEPTED",
        accepted_at: new Date(),
      }),
    });
  } catch (error: any) {
    await conn.rollback().catch(() => {});
    const status = error.status || 500;
    return NextResponse.json(
      { success: false, code: error.code, error: error.message || "Failed to accept lead" },
      { status }
    );
  } finally {
    conn.release();
  }
}
