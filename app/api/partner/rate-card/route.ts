import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";

/**
 * READ-ONLY CENTRAL RATE CARD (SRS Section 8)
 * Reads directly from the existing website database tables:
 * `categories`, `rate_headings`, `rate_cards`, and `services`.
 * Zero duplicate rate card tables; Partner can only view, never edit.
 */
export async function GET(req: NextRequest) {
  const auth = await requirePartner(req);
  if ("error" in auth) return auth.error;

  try {
    const categoryIdParam = req.nextUrl.searchParams.get("category_id");
    const search = (req.nextUrl.searchParams.get("search") || "").trim().toLowerCase();

    const [categories]: any = await pool.query(
      `SELECT id, title, labour_charges, status FROM categories ORDER BY id ASC`
    );

    const rcParams: any[] = [];
    let rcWhere = "1=1";
    if (categoryIdParam && Number.isFinite(Number(categoryIdParam))) {
      rcWhere += " AND rc.category_id = ?";
      rcParams.push(Number(categoryIdParam));
    }

    const [rateCardRows]: any = await pool.query(
      `SELECT rc.id, rc.category_id, rc.heading_id, rc.part_name, rc.price, rc.labour_charges,
              c.title AS category_title, h.title AS heading_title
       FROM rate_cards rc
       LEFT JOIN categories c ON c.id = rc.category_id
       LEFT JOIN rate_headings h ON h.id = rc.heading_id
       WHERE ${rcWhere}
       ORDER BY rc.category_id ASC, rc.heading_id ASC, rc.part_name ASC`,
      rcParams
    ).catch(() => [[]]);

    const svcParams: any[] = [];
    let svcWhere = "1=1";
    if (categoryIdParam && Number.isFinite(Number(categoryIdParam))) {
      svcWhere += " AND s.category_id = ?";
      svcParams.push(Number(categoryIdParam));
    }

    const [serviceRows]: any = await pool.query(
      `SELECT s.id, s.category_id, s.title, s.selling_price, s.original_price, s.warranty_days,
              c.title AS category_title
       FROM services s
       LEFT JOIN categories c ON c.id = s.category_id
       WHERE ${svcWhere}
       ORDER BY s.category_id ASC, s.title ASC`,
      svcParams
    ).catch(async () => {
      // Fallback if live schema uses `price` instead of `selling_price`
      const [fallback]: any = await pool.query(
        `SELECT s.id, s.category_id, s.title, s.price AS selling_price, c.title AS category_title
         FROM services s
         LEFT JOIN categories c ON c.id = s.category_id
         WHERE ${svcWhere}
         ORDER BY s.category_id ASC, s.title ASC`,
        svcParams
      );
      return [fallback];
    });

    const filterFn = (item: { name: string; category_title: string; heading_title?: string }) => {
      if (!search) return true;
      return (
        item.name.toLowerCase().includes(search) ||
        item.category_title.toLowerCase().includes(search) ||
        (item.heading_title || "").toLowerCase().includes(search)
      );
    };

    const spare_parts = (rateCardRows || [])
      .map((rc: any) => ({
        rate_card_id: Number(rc.id),
        category_id: Number(rc.category_id),
        category_title: rc.category_title || "General",
        heading_title: rc.heading_title || "Spare Parts",
        name: rc.part_name,
        price: Number(rc.price || 0),
        labour_charges: Number(rc.labour_charges || 0),
        editable: false,
      }))
      .filter(filterFn);

    const services = (serviceRows || [])
      .map((s: any) => ({
        service_id: Number(s.id),
        category_id: Number(s.category_id),
        category_title: s.category_title || "Service",
        name: s.title,
        price: Number(s.selling_price ?? s.price ?? 0),
        warranty_days: Number(s.warranty_days || 45),
        editable: false,
      }))
      .filter(filterFn);

    return NextResponse.json({
      success: true,
      read_only: true,
      categories: categories || [],
      spare_parts,
      services,
    });
  } catch (error: any) {
    console.error("[GET /api/partner/rate-card]", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
