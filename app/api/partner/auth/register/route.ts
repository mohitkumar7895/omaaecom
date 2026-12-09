import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "@/lib/db";
import { signPartnerToken } from "@/lib/partner/auth";
import { writeAuditLog } from "@/lib/partner/audit";
import { geocodeAddress } from "@/lib/partner/providers";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      full_name,
      mobile,
      email,
      password,
      profile_photo_url,
      address,
      city,
      service_area,
      experience_years,
      service_category_ids,
      emergency_contact_name,
      emergency_contact_phone,
      bank_account_holder,
      bank_name,
      bank_branch,
      bank_account_number,
      bank_ifsc,
      cancelled_cheque_url,
      documents,
      base_lat,
      base_lng,
    } = body;

    const cleanMobile = String(mobile || "").replace(/\D/g, "").slice(-10);
    const resolvedAddress = String(address || service_area || city || "Not specified").trim();
    const resolvedArea = String(service_area || address || city || "").trim();

    if (!full_name || cleanMobile.length !== 10) {
      return NextResponse.json(
        { success: false, error: "Full name and valid 10-digit mobile number are required." },
        { status: 400 }
      );
    }
    if (!resolvedArea) {
      return NextResponse.json(
        { success: false, error: "Please enter your City / Service Area." },
        { status: 400 }
      );
    }
    if (!password || String(password).length < 6) {
      return NextResponse.json(
        { success: false, error: "Please set a password of at least 6 characters." },
        { status: 400 }
      );
    }
    const passwordHash = await bcrypt.hash(String(password), 10);

    const [existing]: any = await pool.query(`SELECT id FROM partners WHERE mobile = ? LIMIT 1`, [
      cleanMobile,
    ]);
    if (existing && existing.length > 0) {
      return NextResponse.json(
        { success: false, error: "A partner account with this mobile number already exists." },
        { status: 409 }
      );
    }

    let lat = Number.isFinite(Number(base_lat)) && base_lat !== null && base_lat !== "" ? Number(base_lat) : null;
    let lng = Number.isFinite(Number(base_lng)) && base_lng !== null && base_lng !== "" ? Number(base_lng) : null;
    if (lat === null || lng === null) {
      const geo = await geocodeAddress(`${resolvedAddress} ${city || ""}`.trim());
      lat = geo.lat;
      lng = geo.lng;
    }

    const partnerCode = `OMAA-P-${Math.floor(100000 + Math.random() * 900000)}`;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [ins]: any = await conn.query(
        `INSERT INTO partners (
          partner_code, name, full_name, mobile, email, password_hash, profile_photo_url,
          address, city, service_area, base_lat, base_lng, experience_years,
          emergency_contact_name, emergency_contact_phone,
          bank_account_holder, bank_name, bank_branch, bank_account_number, bank_ifsc, cancelled_cheque_url,
          kyc_status, is_active, is_available
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', FALSE, FALSE)`,
        [
          partnerCode,
          String(full_name).trim(),
          String(full_name).trim(),
          cleanMobile,
          email || null,
          passwordHash,
          profile_photo_url || null,
          resolvedAddress,
          city || null,
          resolvedArea || null,
          lat,
          lng,
          experience_years || null,
          emergency_contact_name || null,
          emergency_contact_phone || null,
          bank_account_holder || null,
          bank_name || null,
          bank_branch || null,
          bank_account_number || null,
          bank_ifsc || null,
          cancelled_cheque_url || null,
        ]
      );

      const partnerId = Number(ins.insertId);

      // Save Service Categories
      if (Array.isArray(service_category_ids) && service_category_ids.length > 0) {
        for (const catId of service_category_ids) {
          const idNum = Number(catId);
          if (Number.isFinite(idNum) && idNum > 0) {
            await conn.query(
              `INSERT IGNORE INTO partner_categories (partner_id, category_id) VALUES (?, ?)`,
              [partnerId, idNum]
            );
          }
        }
      }

      // Save Identity Documents
      if (Array.isArray(documents) && documents.length > 0) {
        for (const doc of documents) {
          if (doc?.doc_type && doc?.file_url) {
            await conn.query(
              `INSERT INTO partner_documents (partner_id, doc_type, doc_number, file_url, status)
               VALUES (?, ?, ?, ?, 'PENDING')`,
              [partnerId, doc.doc_type, doc.doc_number || null, doc.file_url]
            );
          }
        }
      }

      // Initialize default 7-day weekly availability schedule
      for (let day = 0; day <= 6; day++) {
        await conn.query(
          `INSERT IGNORE INTO partner_weekly_schedule
           (partner_id, day_of_week, is_available, morning_slot, afternoon_slot, evening_slot)
           VALUES (?, ?, TRUE, TRUE, TRUE, TRUE)`,
          [partnerId, day]
        );
      }

      await conn.commit();

      const token = signPartnerToken({ partnerId, mobile: cleanMobile });

      await writeAuditLog({
        actorType: "PARTNER",
        actorId: partnerId,
        action: "PARTNER_REGISTERED",
        entityType: "partner",
        entityId: partnerId,
        newValues: { partnerCode, full_name, mobile: cleanMobile, service_category_ids },
        req,
      });

      return NextResponse.json(
        {
          success: true,
          message: "Registration submitted. Your account will become active after Super Admin KYC verification.",
          token,
          partner: {
            id: partnerId,
            partner_code: partnerCode,
            full_name,
            mobile: cleanMobile,
            kyc_status: "PENDING",
            is_active: false,
          },
        },
        { status: 201 }
      );
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  } catch (error: any) {
    console.error("[POST /api/partner/auth/register]", error);
    return NextResponse.json({ success: false, error: error.message || "Registration failed" }, { status: 500 });
  }
}
