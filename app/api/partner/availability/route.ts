import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const pid = auth.partner.partnerId;
  try {
    const [[partnerRow]]: any = await pool.query(
      `SELECT is_available, max_daily_jobs, current_lat, current_lng, location_updated_at
       FROM partners WHERE id = ? LIMIT 1`,
      [pid]
    );
    const [weekly]: any = await pool.query(
      `SELECT day_of_week, is_available, morning_slot, afternoon_slot, evening_slot, custom_start_time, custom_end_time
       FROM partner_weekly_schedule WHERE partner_id = ? ORDER BY day_of_week ASC`,
      [pid]
    );
    const [holidays]: any = await pool.query(
      `SELECT id, holiday_date, reason FROM partner_holidays
       WHERE partner_id = ? AND holiday_date >= CURDATE() ORDER BY holiday_date ASC`,
      [pid]
    );
    const [bookedSlots]: any = await pool.query(
      `SELECT id AS booking_id, order_id, booking_date, time_slot, job_status, category
       FROM bookings
       WHERE assigned_partner_id = ? AND booking_date >= CURDATE() AND job_status NOT IN ('CANCELLED')
       ORDER BY booking_date ASC`,
      [pid]
    );

    return NextResponse.json({
      success: true,
      is_available: Boolean(partnerRow?.is_available),
      max_daily_jobs: Number(partnerRow?.max_daily_jobs || 5),
      current_lat: partnerRow?.current_lat ? Number(partnerRow.current_lat) : null,
      current_lng: partnerRow?.current_lng ? Number(partnerRow.current_lng) : null,
      weekly_schedule: (weekly || []).map((w: any) => ({
        ...w,
        is_available: Boolean(w.is_available),
        morning_slot: Boolean(w.morning_slot),
        afternoon_slot: Boolean(w.afternoon_slot),
        evening_slot: Boolean(w.evening_slot),
      })),
      holidays: holidays || [],
      already_booked_slots: bookedSlots || [],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  const pid = auth.partner.partnerId;
  try {
    const body = await req.json();
    const updates: string[] = [];
    const values: any[] = [];

    if (typeof body.is_available === "boolean") {
      updates.push("is_available = ?");
      values.push(body.is_available ? 1 : 0);
    }
    if (Number.isFinite(Number(body.max_daily_jobs)) && Number(body.max_daily_jobs) > 0) {
      updates.push("max_daily_jobs = ?");
      values.push(Math.min(30, Math.max(1, Number(body.max_daily_jobs))));
    }
    if (Number.isFinite(Number(body.current_lat)) && Number.isFinite(Number(body.current_lng))) {
      updates.push("current_lat = ?, current_lng = ?, location_updated_at = NOW()");
      values.push(Number(body.current_lat), Number(body.current_lng));
    }

    if (updates.length > 0) {
      values.push(pid);
      await pool.query(`UPDATE partners SET ${updates.join(", ")} WHERE id = ?`, values);
    }

    if (Array.isArray(body.weekly_schedule)) {
      for (const d of body.weekly_schedule) {
        const dow = Number(d.day_of_week);
        if (dow >= 0 && dow <= 6) {
          await pool.query(
            `INSERT INTO partner_weekly_schedule
             (partner_id, day_of_week, is_available, morning_slot, afternoon_slot, evening_slot, custom_start_time, custom_end_time)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               is_available = VALUES(is_available),
               morning_slot = VALUES(morning_slot),
               afternoon_slot = VALUES(afternoon_slot),
               evening_slot = VALUES(evening_slot),
               custom_start_time = VALUES(custom_start_time),
               custom_end_time = VALUES(custom_end_time)`,
            [
              pid,
              dow,
              d.is_available ? 1 : 0,
              d.morning_slot ? 1 : 0,
              d.afternoon_slot ? 1 : 0,
              d.evening_slot ? 1 : 0,
              d.custom_start_time || null,
              d.custom_end_time || null,
            ]
          );
        }
      }
    }

    if (body.add_holiday?.holiday_date) {
      await pool.query(
        `INSERT INTO partner_holidays (partner_id, holiday_date, reason)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE reason = VALUES(reason)`,
        [pid, body.add_holiday.holiday_date, body.add_holiday.reason || null]
      );
    }

    if (body.remove_holiday_id) {
      await pool.query(`DELETE FROM partner_holidays WHERE id = ? AND partner_id = ?`, [
        Number(body.remove_holiday_id),
        pid,
      ]);
    }

    return NextResponse.json({ success: true, message: "Availability updated." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
