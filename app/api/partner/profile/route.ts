import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePartner } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";

export async function GET(req: NextRequest) {
  const auth = await requirePartner(req, { allowUnverified: true });
  if ("error" in auth) return auth.error;

  try {
    const [rows]: any = await pool.query(`SELECT * FROM partners WHERE id = ? LIMIT 1`, [
      auth.partner.partnerId,
    ]);
    const [cats]: any = await pool.query(
      `SELECT c.id, c.title FROM partner_categories pc
       JOIN categories c ON c.id = pc.category_id
       WHERE pc.partner_id = ?`,
      [auth.partner.partnerId]
    );
    const [docs]: any = await pool.query(
      `SELECT id, doc_type, doc_number, file_url, status, rejection_reason, created_at
       FROM partner_documents WHERE partner_id = ? ORDER BY id DESC`,
      [auth.partner.partnerId]
    );

    const p = rows?.[0];
    if (!p) {
      return NextResponse.json({ success: false, error: "Partner not found" }, { status: 404 });
    }
    delete p.password_hash;

    return NextResponse.json({
      success: true,
      partner: {
        ...p,
        is_active: Boolean(p.is_active),
        is_available: Boolean(p.is_available),
        wallet_balance: Number(p.wallet_balance || 0),
        rating_avg: Number(p.rating_avg || 5),
        categories: cats || [],
        documents: docs || [],
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requirePartner(req, { allowUnverified: true });
  if ("error" in auth) return auth.error;

  try {
    const { doc_type, doc_number, file_url } = await req.json();
    if (!doc_type || !file_url) {
      return NextResponse.json({ success: false, error: "doc_type and file_url are required." }, { status: 400 });
    }

    const [ins]: any = await pool.query(
      `INSERT INTO partner_documents (partner_id, doc_type, doc_number, file_url, status)
       VALUES (?, ?, ?, ?, 'PENDING')`,
      [auth.partner.partnerId, doc_type, doc_number || null, file_url]
    );

    await writeAuditLog({
      actorType: "PARTNER",
      actorId: auth.partner.partnerId,
      action: "PARTNER_KYC_DOC_UPLOADED",
      entityType: "partner_document",
      entityId: ins.insertId,
      newValues: { doc_type, doc_number },
      req,
    });

    return NextResponse.json({ success: true, document_id: ins.insertId }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
