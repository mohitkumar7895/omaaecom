import pool from "@/lib/db";
import { getPartnerSystemSettings } from "./settings";
import { geocodeAddress, haversineMeters, sendLeadBellPush } from "./providers";
import { createPartnerNotification, writeAuditLog } from "./audit";

function classifyTimeSlot(timeSlot: string | null | undefined): "morning" | "afternoon" | "evening" {
  const s = String(timeSlot || "").toLowerCase();
  if (s.includes("morning") || s.includes("08:") || s.includes("09:") || s.includes("10:") || s.includes("11:") || s.includes("am")) {
    return "morning";
  }
  if (s.includes("evening") || s.includes("04:") || s.includes("05:") || s.includes("06:") || s.includes("07:") || s.includes("16:") || s.includes("17:") || s.includes("18:") || s.includes("19:")) {
    return "evening";
  }
  return "afternoon";
}

/**
 * Finds eligible partners matching:
 * 1. KYC APPROVED + Active + Available
 * 2. Service Category match (if category_id known)
 * 3. GPS Radius match
 * 4. Weekly Calendar & Holiday check
 * 5. Daily Max Jobs check
 * 6. Not already dispatched for this booking
 */
export async function findEligiblePartnersForBooking(
  booking: any,
  limit: number,
  hubArea?: string
): Promise<any[]> {
  const bookingDate = booking.booking_date
    ? String(booking.booking_date).slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const dayOfWeek = new Date(`${bookingDate}T00:00:00Z`).getUTCDay();
  const slotKind = classifyTimeSlot(booking.time_slot);

  const [candidates]: any = await pool.query(
    `SELECT p.*,
       (SELECT COUNT(*) FROM bookings b2
        WHERE b2.assigned_partner_id = p.id
          AND DATE(b2.booking_date) = ?
          AND b2.job_status NOT IN ('CANCELLED')) AS booked_today_count,
       pws.is_available AS day_available,
       pws.morning_slot,
       pws.afternoon_slot,
       pws.evening_slot
     FROM partners p
     LEFT JOIN partner_weekly_schedule pws
       ON pws.partner_id = p.id AND pws.day_of_week = ?
     WHERE p.kyc_status = 'APPROVED'
       AND p.is_active = 1
       AND p.is_available = 1
       AND p.id NOT IN (
         SELECT ld.partner_id FROM lead_dispatches ld WHERE ld.booking_id = ?
       )
       AND p.id NOT IN (
         SELECT ph.partner_id FROM partner_holidays ph WHERE ph.holiday_date = ?
       )
       AND (
         ? IS NULL
         OR EXISTS (
           SELECT 1 FROM partner_categories pc
           WHERE pc.partner_id = p.id AND pc.category_id = ?
         )
       )`,
    [
      bookingDate,
      dayOfWeek,
      booking.id,
      bookingDate,
      booking.category_id ?? null,
      booking.category_id ?? null,
    ]
  );

  const custLat = booking.customer_lat !== null && booking.customer_lat !== undefined ? Number(booking.customer_lat) : null;
  const custLng = booking.customer_lng !== null && booking.customer_lng !== undefined ? Number(booking.customer_lng) : null;

  const normalizedHub = (hubArea || "").trim().toLowerCase();
  const addressLower = String(booking.address || "").toLowerCase();

  const mapped = (candidates || [])
    .filter((p: any) => {
      if (Number(p.booked_today_count || 0) >= Number(p.max_daily_jobs || 5)) {
        return false;
      }
      if (p.day_available !== null && p.day_available !== undefined && !Boolean(p.day_available)) {
        return false;
      }
      if (p.day_available !== null && p.day_available !== undefined) {
        if (slotKind === "morning" && !Boolean(p.morning_slot)) return false;
        if (slotKind === "afternoon" && !Boolean(p.afternoon_slot)) return false;
        if (slotKind === "evening" && !Boolean(p.evening_slot)) return false;
      }
      return true;
    })
    .map((p: any) => {
      const pLat = p.current_lat ?? p.base_lat;
      const pLng = p.current_lng ?? p.base_lng;
      let distanceKm = 0;
      if (custLat !== null && custLng !== null && pLat !== null && pLng !== null) {
        distanceKm = haversineMeters(custLat, custLng, Number(pLat), Number(pLng)) / 1000;
      }
      const pArea = String(p.service_area || "").trim().toLowerCase();
      const hubMatched = normalizedHub
        ? pArea.includes(normalizedHub) || normalizedHub.includes(pArea)
        : Boolean(pArea && addressLower.includes(pArea));
      return { ...p, distanceKm, hubMatched };
    });

  // If Admin explicitly selected a Location/Hub, filter to partners in that Hub
  if (normalizedHub) {
    const hubOnly = mapped
      .filter((p: any) => p.hubMatched)
      .sort((a: any, b: any) => a.distanceKm - b.distanceKm || Number(b.rating_avg) - Number(a.rating_avg));
    if (hubOnly.length > 0) return hubOnly.slice(0, limit);
  }

  // Otherwise prioritize partners whose service_area matches booking address, then GPS radius
  const filtered = mapped
    .filter((p: any) => {
      const radiusKm = Number(p.service_radius_km || 25);
      return p.hubMatched || p.distanceKm <= radiusKm || custLat === null;
    })
    .sort((a: any, b: any) => {
      if (a.hubMatched !== b.hubMatched) return a.hubMatched ? -1 : 1;
      return a.distanceKm - b.distanceKm || Number(b.rating_avg) - Number(a.rating_avg);
    });

  return filtered.slice(0, limit);
}

/**
 * Dispatches a lead wave (Automatic to 2-3 eligible partners OR by Location/Hub OR Manual to a specific partner).
 */
export async function dispatchLeadWave(
  bookingId: number,
  options: { manualPartnerId?: number; hubArea?: string; adminId?: number | null } = {}
): Promise<{ dispatchedCount: number; partnerIds: number[]; expiresAt: string; batchNo: number }> {
  const settings = await getPartnerSystemSettings();

  const [bookingRows]: any = await pool.query(`SELECT * FROM bookings WHERE id = ? LIMIT 1`, [bookingId]);
  if (!bookingRows || bookingRows.length === 0) {
    throw new Error("Booking not found");
  }
  const booking = bookingRows[0];

  if (booking.assigned_partner_id) {
    throw new Error("Booking is already assigned to a partner");
  }

  // Ensure GPS coordinates exist for customer address
  if ((booking.customer_lat === null || booking.customer_lng === null) && booking.address) {
    const geo = await geocodeAddress(booking.address);
    booking.customer_lat = geo.lat;
    booking.customer_lng = geo.lng;
    await pool.query(`UPDATE bookings SET customer_lat = ?, customer_lng = ? WHERE id = ?`, [
      geo.lat,
      geo.lng,
      bookingId,
    ]);
  }

  const expiresDate = new Date(Date.now() + settings.lead_accept_timeout_sec * 1000);

  const [batchRows]: any = await pool.query(
    `SELECT COALESCE(MAX(batch_no), 0) AS max_batch FROM lead_dispatches WHERE booking_id = ?`,
    [bookingId]
  );
  const batchNo = Number(batchRows?.[0]?.max_batch || 0) + 1;

  let targets: any[] = [];
  if (options.manualPartnerId) {
    const [pRows]: any = await pool.query(`SELECT * FROM partners WHERE id = ? LIMIT 1`, [
      options.manualPartnerId,
    ]);
    if (!pRows || pRows.length === 0) throw new Error("Selected partner not found");
    targets = pRows;
  } else {
    targets = await findEligiblePartnersForBooking(booking, settings.lead_batch_size, options.hubArea);
  }

  const dispatchedPartnerIds: number[] = [];

  for (const partner of targets) {
    const [devices]: any = await pool.query(
      `SELECT fcm_token, platform FROM partner_devices WHERE partner_id = ? AND is_active = 1`,
      [partner.id]
    );

    const [ins]: any = await pool.query(
      `INSERT INTO lead_dispatches
       (booking_id, partner_id, batch_no, dispatch_type, status, expires_at, push_status, created_by_admin_id)
       VALUES (?, ?, ?, ?, 'PENDING', DATE_ADD(NOW(), INTERVAL ? SECOND), 'QUEUED', ?)`,
      [
        bookingId,
        partner.id,
        batchNo,
        options.manualPartnerId ? "MANUAL" : "AUTO",
        settings.lead_accept_timeout_sec,
        options.adminId ?? null,
      ]
    );

    const dispatchId = Number(ins.insertId);
    const pushResult = await sendLeadBellPush({
      tokens: devices || [],
      title: "New OMAA Service Lead!",
      body: `${booking.category || "Service"} • ${booking.booking_date || "Today"} ${booking.time_slot || ""}`.trim(),
      data: {
        type: "NEW_LEAD",
        dispatch_id: String(dispatchId),
        booking_id: String(bookingId),
        expires_at: expiresDate.toISOString(),
        timeout_sec: String(settings.lead_accept_timeout_sec),
      },
    });

    await pool.query(
      `UPDATE lead_dispatches SET push_status = ?, push_message_id = ? WHERE id = ?`,
      [pushResult.status, pushResult.messageId, dispatchId]
    );

    await createPartnerNotification({
      partnerId: Number(partner.id),
      bookingId,
      category: "NEW_LEAD",
      title: "New Service Lead Available",
      body: `New ${booking.category || "Service"} lead (#${booking.order_id}). Respond within ${settings.lead_accept_timeout_sec}s.`,
      data: {
        dispatch_id: dispatchId,
        booking_id: bookingId,
        expires_at: expiresDate.toISOString(),
      },
    });

    dispatchedPartnerIds.push(Number(partner.id));
  }

  if (dispatchedPartnerIds.length > 0) {
    await pool.query(`UPDATE bookings SET job_status = 'DISPATCHING' WHERE id = ? AND job_status = 'NEW'`, [
      bookingId,
    ]);
  }

  await writeAuditLog({
    actorType: options.adminId ? "SUPER_ADMIN" : "SYSTEM",
    actorId: options.adminId ?? null,
    action: options.manualPartnerId ? "LEAD_MANUAL_DISPATCH" : "LEAD_AUTO_DISPATCH",
    entityType: "booking",
    entityId: bookingId,
    newValues: { batchNo, dispatchedPartnerIds, expiresAt: expiresDate.toISOString() },
  });

  return {
    dispatchedCount: dispatchedPartnerIds.length,
    partnerIds: dispatchedPartnerIds,
    expiresAt: expiresDate.toISOString(),
    batchNo,
  };
}

/**
 * Marks timed-out PENDING dispatches as TIMEOUT and escalates unassigned bookings to the next eligible wave.
 */
export async function processExpiredLeadDispatches(): Promise<{
  timedOutCount: number;
  escalatedBookingIds: number[];
}> {
  const [expired]: any = await pool.query(
    `SELECT id, booking_id FROM lead_dispatches
     WHERE status = 'PENDING' AND expires_at <= NOW()`
  );

  if (!expired || expired.length === 0) {
    return { timedOutCount: 0, escalatedBookingIds: [] };
  }

  const ids = expired.map((e: any) => e.id);
  const affectedBookings = Array.from(new Set<number>(expired.map((e: any) => Number(e.booking_id))));

  await pool.query(
    `UPDATE lead_dispatches SET status = 'TIMEOUT', responded_at = NOW() WHERE id IN (?)`,
    [ids]
  );

  const escalatedBookingIds: number[] = [];
  for (const bookingId of affectedBookings) {
    const [bRows]: any = await pool.query(
      `SELECT id, assigned_partner_id, job_status FROM bookings WHERE id = ? LIMIT 1`,
      [bookingId]
    );
    if (!bRows?.[0] || bRows[0].assigned_partner_id || bRows[0].job_status === "CANCELLED") {
      continue;
    }

    const [activePending]: any = await pool.query(
      `SELECT COUNT(*) AS cnt FROM lead_dispatches WHERE booking_id = ? AND status = 'PENDING'`,
      [bookingId]
    );
    if (Number(activePending?.[0]?.cnt || 0) === 0) {
      const res = await dispatchLeadWave(bookingId);
      if (res.dispatchedCount > 0) {
        escalatedBookingIds.push(bookingId);
      }
    }
  }

  return { timedOutCount: ids.length, escalatedBookingIds };
}
