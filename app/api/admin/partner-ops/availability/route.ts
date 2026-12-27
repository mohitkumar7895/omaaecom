import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import { ensureMonthlyAvailabilityTables } from "@/lib/partner/availability";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    await ensureMonthlyAvailabilityTables();
    const monthYm = req.nextUrl.searchParams.get("month") || new Date().toISOString().slice(0, 7);
    const location = (req.nextUrl.searchParams.get("location") || "").trim().toLowerCase();
    const categoryId = req.nextUrl.searchParams.get("category_id");

    const [partners]: any = await pool.query(`
      SELECT p.id, p.partner_code, p.full_name, p.mobile, p.service_area, p.kyc_status, p.is_active, p.is_available,
        GROUP_CONCAT(DISTINCT pc.category_id) AS category_ids,
        GROUP_CONCAT(DISTINCT c.title SEPARATOR ', ') AS category_names
      FROM partners p
      LEFT JOIN partner_categories pc ON pc.partner_id = p.id
      LEFT JOIN categories c ON c.id = pc.category_id
      WHERE p.kyc_status = 'APPROVED' AND p.is_active = 1
      GROUP BY p.id
      ORDER BY p.full_name ASC
    `);

    const [monthlyRows]: any = await pool.query(
      `SELECT partner_id, DATE_FORMAT(avail_date, '%Y-%m-%d') AS avail_date, status, morning_slot, afternoon_slot, evening_slot
       FROM partner_monthly_availability
       WHERE DATE_FORMAT(avail_date, '%Y-%m') = ?`,
      [monthYm]
    );

    const [submissions]: any = await pool.query(
      `SELECT partner_id, submitted_at FROM partner_availability_submissions WHERE month_ym = ?`,
      [monthYm]
    );

    const subMap: Record<number, string> = {};
    for (const s of submissions || []) {
      subMap[Number(s.partner_id)] = s.submitted_at;
    }

    const datesByPartner: Record<number, Record<string, any>> = {};
    for (const r of monthlyRows || []) {
      const pid = Number(r.partner_id);
      if (!datesByPartner[pid]) datesByPartner[pid] = {};
      datesByPartner[pid][r.avail_date] = {
        status: r.status,
        morning_slot: Boolean(r.morning_slot),
        afternoon_slot: Boolean(r.afternoon_slot),
        evening_slot: Boolean(r.evening_slot),
      };
    }

    const filtered = (partners || []).filter((p: any) => {
      if (location && !String(p.service_area || "").toLowerCase().includes(location)) return false;
      if (categoryId && Number.isFinite(Number(categoryId))) {
        const catList = String(p.category_ids || "")
          .split(",")
          .map((x) => x.trim());
        if (!catList.includes(String(categoryId))) return false;
      }
      return true;
    });

    return NextResponse.json({
      success: true,
      month: monthYm,
      partners: filtered.map((p: any) => ({
        id: Number(p.id),
        partner_code: p.partner_code,
        full_name: p.full_name,
        mobile: p.mobile,
        service_area: p.service_area,
        category_names: p.category_names || "All",
        is_available: Boolean(p.is_available),
        submitted_at: subMap[Number(p.id)] || null,
        dates: datesByPartner[Number(p.id)] || {},
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
