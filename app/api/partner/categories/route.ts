import { NextResponse } from "next/server";
import pool from "@/lib/db";

/**
 * Public read-only list of active OMAA service categories for Partner Registration chips.
 */
export async function GET() {
  try {
    const [rows]: any = await pool.query(
      `SELECT id, title, image_url, labour_charges FROM categories WHERE status = 'Active' ORDER BY id ASC`
    );
    return NextResponse.json({ success: true, categories: rows || [] });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message, categories: [] }, { status: 500 });
  }
}
