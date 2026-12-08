import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireAdmin } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const [rules]: any = await pool.query(`
      SELECT cr.*, c.title AS category_title
      FROM commission_rules cr
      LEFT JOIN categories c ON c.id = cr.category_id
      ORDER BY cr.category_id IS NOT NULL, cr.category_id ASC, cr.stage ASC
    `);
    const [categories]: any = await pool.query(`SELECT id, title FROM categories ORDER BY id ASC`);
    return NextResponse.json({ success: true, rules: rules || [], categories: categories || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireAdmin(req);
  if ("error" in auth) return auth.error;

  try {
    const { category_id, stage, model, fixed_amount, percentage_rate, is_active } = await req.json();
    const catId = category_id === null || category_id === "" || category_id === undefined ? null : Number(category_id);

    if (!["LEAD_ACCEPTANCE", "JOB_COMPLETION"].includes(stage)) {
      return NextResponse.json({ success: false, error: "Invalid stage" }, { status: 400 });
    }
    if (!["FIXED", "PERCENTAGE", "FIXED_PLUS_PERCENTAGE"].includes(model)) {
      return NextResponse.json({ success: false, error: "Invalid commission model" }, { status: 400 });
    }

    const [existing]: any = await pool.query(
      `SELECT id FROM commission_rules WHERE ${catId === null ? "category_id IS NULL" : "category_id = ?"} AND stage = ? LIMIT 1`,
      catId === null ? [stage] : [catId, stage]
    );

    if (existing?.[0]) {
      await pool.query(
        `UPDATE commission_rules SET model = ?, fixed_amount = ?, percentage_rate = ?, is_active = ?, updated_by_admin_id = ?
         WHERE id = ?`,
        [model, Number(fixed_amount || 0), Number(percentage_rate || 0), is_active === false ? 0 : 1, auth.admin.adminId, existing[0].id]
      );
    } else {
      await pool.query(
        `INSERT INTO commission_rules (category_id, stage, model, fixed_amount, percentage_rate, is_active, updated_by_admin_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [catId, stage, model, Number(fixed_amount || 0), Number(percentage_rate || 0), is_active === false ? 0 : 1, auth.admin.adminId]
      );
    }

    await writeAuditLog({
      actorType: "SUPER_ADMIN",
      actorId: auth.admin.adminId,
      action: "COMMISSION_RULE_UPDATED",
      entityType: "commission_rule",
      entityId: `${catId ?? "GLOBAL"}_${stage}`,
      newValues: { category_id: catId, stage, model, fixed_amount, percentage_rate, is_active },
      req,
    });

    return NextResponse.json({ success: true, message: "Commission rule saved." });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
