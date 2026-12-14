import pool from "@/lib/db";

export type SelectionMode = "ALL" | "MANUAL";

export interface LocationNode {
  id: number;
  title: string;
  slug: string;
  url: string;
  page_type: string;
  parent_id: number | null;
  zone_id: number | null;
  city: string | null;
  area: string | null;
  is_active: boolean;
  depth: number;
}

export interface HierarchyConfig {
  parent_location_id: number;
  areas_mode: SelectionMode;
  selected_area_ids: number[];
  societies_mode: SelectionMode;
  selected_society_ids: number[];
  avenues_mode: SelectionMode;
  selected_avenue_ids: number[];
  categories_mode: SelectionMode;
  selected_category_ids: number[];
  services_mode: SelectionMode;
  selected_service_ids: number[];
}

export async function ensureLocationHierarchyTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS location_hierarchy_configs (
      id INT AUTO_INCREMENT PRIMARY KEY,
      parent_location_id INT NOT NULL UNIQUE,
      areas_mode ENUM('ALL','MANUAL') DEFAULT 'ALL',
      selected_area_ids JSON NULL,
      societies_mode ENUM('ALL','MANUAL') DEFAULT 'ALL',
      selected_society_ids JSON NULL,
      avenues_mode ENUM('ALL','MANUAL') DEFAULT 'ALL',
      selected_avenue_ids JSON NULL,
      categories_mode ENUM('ALL','MANUAL') DEFAULT 'ALL',
      selected_category_ids JSON NULL,
      services_mode ENUM('ALL','MANUAL') DEFAULT 'ALL',
      selected_service_ids JSON NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}

function parseJsonIds(val: any): number[] {
  if (Array.isArray(val)) return val.map(Number).filter(Number.isFinite);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isFinite) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Recursively fetches ALL active descendant locations under a given parentId
 * using iterative BFS (compatible with all MySQL versions, variable depth).
 */
export async function getRecursiveDescendants(parentId: number): Promise<LocationNode[]> {
  const visited = new Set<number>([parentId]);
  const results: LocationNode[] = [];
  let frontier: number[] = [parentId];
  let depth = 1;

  while (frontier.length > 0 && depth <= 10) {
    const placeholders = frontier.map(() => "?").join(",");
    const [rows]: any = await pool.query(
      `SELECT id, title, slug, url, page_type, parent_id, zone_id, city, area, is_active
       FROM sitemap_links
       WHERE parent_id IN (${placeholders})
         AND is_active = 1
         AND COALESCE(page_type, 'location') != 'service'
       ORDER BY title ASC`,
      frontier
    );

    const nextFrontier: number[] = [];
    for (const r of rows || []) {
      const id = Number(r.id);
      if (visited.has(id)) continue;
      visited.add(id);
      results.push({
        id,
        title: r.title,
        slug: r.slug || "",
        url: r.url || "",
        page_type: (r.page_type || "area").toLowerCase(),
        parent_id: r.parent_id ? Number(r.parent_id) : null,
        zone_id: r.zone_id ? Number(r.zone_id) : null,
        city: r.city || null,
        area: r.area || null,
        is_active: Boolean(r.is_active),
        depth,
      });
      nextFrontier.push(id);
    }
    frontier = nextFrontier;
    depth += 1;
  }

  return results;
}

export function classifyDescendants(nodes: LocationNode[]) {
  const areas: LocationNode[] = [];
  const societies: LocationNode[] = [];
  const avenues: LocationNode[] = [];

  for (const n of nodes) {
    const t = n.page_type;
    if (["avenue", "building", "block", "child_avenue"].includes(t) || n.depth >= 3) {
      avenues.push(n);
    } else if (["society", "child_society"].includes(t) || n.depth === 2) {
      societies.push(n);
    } else {
      areas.push(n);
    }
  }

  return { areas, societies, avenues };
}

export async function getHierarchyConfig(parentLocationId: number): Promise<HierarchyConfig> {
  await ensureLocationHierarchyTable();
  const [rows]: any = await pool.query(
    `SELECT * FROM location_hierarchy_configs WHERE parent_location_id = ? LIMIT 1`,
    [parentLocationId]
  );
  const row = rows?.[0];
  if (!row) {
    return {
      parent_location_id: parentLocationId,
      areas_mode: "ALL",
      selected_area_ids: [],
      societies_mode: "ALL",
      selected_society_ids: [],
      avenues_mode: "ALL",
      selected_avenue_ids: [],
      categories_mode: "ALL",
      selected_category_ids: [],
      services_mode: "ALL",
      selected_service_ids: [],
    };
  }
  return {
    parent_location_id: parentLocationId,
    areas_mode: row.areas_mode || "ALL",
    selected_area_ids: parseJsonIds(row.selected_area_ids),
    societies_mode: row.societies_mode || "ALL",
    selected_society_ids: parseJsonIds(row.selected_society_ids),
    avenues_mode: row.avenues_mode || "ALL",
    selected_avenue_ids: parseJsonIds(row.selected_avenue_ids),
    categories_mode: row.categories_mode || "ALL",
    selected_category_ids: parseJsonIds(row.selected_category_ids),
    services_mode: row.services_mode || "ALL",
    selected_service_ids: parseJsonIds(row.selected_service_ids),
  };
}
