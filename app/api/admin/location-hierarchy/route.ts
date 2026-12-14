import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import {
  classifyDescendants,
  ensureLocationHierarchyTable,
  getHierarchyConfig,
  getRecursiveDescendants,
} from "@/lib/locations/hierarchy";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    await ensureLocationHierarchyTable();

    const parentIdParam = req.nextUrl.searchParams.get("parent_id");

    const [parentLocations]: any = await pool.query(
      `SELECT id, title, slug, url, page_type, zone_id, city, area, is_active
       FROM sitemap_links
       WHERE page_type = 'location' AND is_active = 1
       ORDER BY title ASC`
    );

    const [categories]: any = await pool.query(
      `SELECT id, title FROM categories ORDER BY title ASC`
    );

    const [services]: any = await pool.query(
      `SELECT id, category_id, title FROM services ORDER BY title ASC`
    ).catch(() => [[]]);

    if (!parentIdParam) {
      return NextResponse.json({
        success: true,
        parent_locations: parentLocations || [],
        categories: categories || [],
        services: services || [],
      });
    }

    const parentId = Number(parentIdParam);
    const descendants = await getRecursiveDescendants(parentId);
    const grouped = classifyDescendants(descendants);
    const config = await getHierarchyConfig(parentId);

    return NextResponse.json({
      success: true,
      parent_locations: parentLocations || [],
      descendants,
      grouped,
      categories: categories || [],
      services: services || [],
      config,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const { parent_id, title, location_type, zone_id } = body;

    if (!parent_id || !title?.trim()) {
      return NextResponse.json(
        { success: false, error: "parent_id and title are required." },
        { status: 400 }
      );
    }

    const [pRows]: any = await pool.query(
      `SELECT id, url, city, zone_id FROM sitemap_links WHERE id = ? LIMIT 1`,
      [Number(parent_id)]
    );
    if (!pRows?.[0]) {
      return NextResponse.json({ success: false, error: "Parent location not found." }, { status: 404 });
    }

    const parent = pRows[0];
    const cleanTitle = title.trim();
    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const baseUrl = String(parent.url || "").replace(/\/$/, "");
    const fullUrl = `${baseUrl}/${slug}`;
    const pageType = (location_type || "area").toLowerCase();

    const [ins]: any = await pool.query(
      `INSERT INTO sitemap_links (
        title, url, slug, page_type, parent_id, zone_id, city, area,
        priority, changefreq, is_active, is_indexable, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0.85, 'weekly', 1, 1, 'published')`,
      [
        cleanTitle,
        fullUrl,
        slug,
        pageType,
        Number(parent_id),
        zone_id ? Number(zone_id) : parent.zone_id || null,
        parent.city || null,
        cleanTitle,
      ]
    );

    return NextResponse.json(
      {
        success: true,
        id: Number(ins.insertId),
        url: fullUrl,
        message: `Added ${cleanTitle} (${pageType}) under parent #${parent_id}`,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    await ensureLocationHierarchyTable();
    const body = await req.json();
    const {
      parent_location_id,
      areas_mode = "ALL",
      selected_area_ids = [],
      societies_mode = "ALL",
      selected_society_ids = [],
      avenues_mode = "ALL",
      selected_avenue_ids = [],
      categories_mode = "ALL",
      selected_category_ids = [],
      services_mode = "ALL",
      selected_service_ids = [],
    } = body;

    if (!parent_location_id) {
      return NextResponse.json({ success: false, error: "parent_location_id is required." }, { status: 400 });
    }

    await pool.query(
      `INSERT INTO location_hierarchy_configs (
        parent_location_id,
        areas_mode, selected_area_ids,
        societies_mode, selected_society_ids,
        avenues_mode, selected_avenue_ids,
        categories_mode, selected_category_ids,
        services_mode, selected_service_ids
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        areas_mode = VALUES(areas_mode),
        selected_area_ids = VALUES(selected_area_ids),
        societies_mode = VALUES(societies_mode),
        selected_society_ids = VALUES(selected_society_ids),
        avenues_mode = VALUES(avenues_mode),
        selected_avenue_ids = VALUES(selected_avenue_ids),
        categories_mode = VALUES(categories_mode),
        selected_category_ids = VALUES(selected_category_ids),
        services_mode = VALUES(services_mode),
        selected_service_ids = VALUES(selected_service_ids)`,
      [
        Number(parent_location_id),
        areas_mode,
        JSON.stringify(selected_area_ids),
        societies_mode,
        JSON.stringify(selected_society_ids),
        avenues_mode,
        JSON.stringify(selected_avenue_ids),
        categories_mode,
        JSON.stringify(selected_category_ids),
        services_mode,
        JSON.stringify(selected_service_ids),
      ]
    );

    return NextResponse.json({ success: true, message: "Location hierarchy selection saved!" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
