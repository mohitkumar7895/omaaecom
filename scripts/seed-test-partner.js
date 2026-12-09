/**
 * Seeds a complete, KYC-Approved Test Partner + Sample Lead in the live MySQL database
 * so you can immediately log in to OMAA Partner App 2.0 and test every screen.
 */
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
require("dotenv").config();

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME,
    port: parseInt(process.env.DB_PORT || "3306", 10),
    connectTimeout: 30000,
  });

  try {
    const mobile = "9876543210";
    const passwordHash = await bcrypt.hash("123456", 10);
    const [existing] = await conn.query(`SELECT id FROM partners WHERE mobile = ? LIMIT 1`, [mobile]);
    let partnerId;

    if (existing.length > 0) {
      partnerId = existing[0].id;
      await conn.query(
        `UPDATE partners
         SET full_name = 'OMAA Test Partner',
             email = 'testpartner@omaacompany.com',
             password_hash = ?,
             kyc_status = 'APPROVED',
             is_active = 1,
             is_available = 1,
             wallet_balance = 2500.00,
             rating_avg = 4.90,
             total_ratings = 18,
             verified_at = NOW()
         WHERE id = ?`,
        [passwordHash, partnerId]
      );
      console.log(`Updated existing Test Partner #${partnerId}`);
    } else {
      const [ins] = await conn.query(
        `INSERT INTO partners (
          partner_code, name, full_name, mobile, email, password_hash, profile_photo_url,
          address, city, service_area, base_lat, base_lng, service_radius_km, experience_years,
          emergency_contact_name, emergency_contact_phone,
          bank_account_holder, bank_name, bank_branch, bank_account_number, bank_ifsc,
          kyc_status, is_active, is_available, max_daily_jobs, wallet_balance, rating_avg, total_ratings, verified_at
        ) VALUES (
          'OMAA-P-TEST01', 'OMAA Test Partner', 'OMAA Test Partner', ?, 'testpartner@omaacompany.com', ?, 'https://omaacompany.com/favicon.ico',
          'Sector 62, Noida, UP', 'Noida', 'Noida, Indirapuram, Delhi NCR', 28.6279, 77.3649, 25.00, '5-10 Years',
          'OMAA Support Desk', '9999999999',
          'OMAA Test Partner', 'State Bank of India', 'Noida Sector 62', '123456789012', 'SBIN0001234',
          'APPROVED', 1, 1, 8, 2500.00, 4.90, 18, NOW()
        )`,
        [mobile, passwordHash]
      );
      partnerId = ins.insertId;
      console.log(`Created Test Partner #${partnerId}`);
    }

    // Link all active categories
    const [cats] = await conn.query(`SELECT id, title FROM categories WHERE status = 'Active' LIMIT 10`);
    for (const c of cats) {
      await conn.query(`INSERT IGNORE INTO partner_categories (partner_id, category_id) VALUES (?, ?)`, [
        partnerId,
        c.id,
      ]);
    }

    // Seed weekly 7-day schedule
    for (let d = 0; d <= 6; d++) {
      await conn.query(
        `INSERT IGNORE INTO partner_weekly_schedule
         (partner_id, day_of_week, is_available, morning_slot, afternoon_slot, evening_slot)
         VALUES (?, ?, 1, 1, 1, 1)`,
        [partnerId, d]
      );
    }

    // Seed KYC docs
    const [docs] = await conn.query(`SELECT id FROM partner_documents WHERE partner_id = ? LIMIT 1`, [partnerId]);
    if (docs.length === 0) {
      await conn.query(
        `INSERT INTO partner_documents (partner_id, doc_type, doc_number, file_url, status, verified_at)
         VALUES
         (?, 'AADHAAR_FRONT', '123412341234', 'https://omaacompany.com/kyc-sample-aadhaar', 'APPROVED', NOW()),
         (?, 'PAN', 'ABCDE1234F', 'https://omaacompany.com/kyc-sample-pan', 'APPROVED', NOW())`,
        [partnerId, partnerId]
      );
    }

    // Seed initial wallet recharge entry if none exists
    const [txns] = await conn.query(
      `SELECT id FROM partner_wallet_transactions WHERE partner_id = ? LIMIT 1`,
      [partnerId]
    );
    if (txns.length === 0) {
      await conn.query(
        `INSERT INTO partner_wallet_transactions
         (partner_id, txn_type, direction, amount, balance_before, balance_after, reference_id, description)
         VALUES (?, 'RECHARGE', 'CREDIT', 2500.00, 0.00, 2500.00, 'INIT-TEST-RECHARGE', 'Initial test wallet recharge')`,
        [partnerId]
      );
    }

    console.log("TEST PARTNER READY:");
    console.log("  Mobile: 9876543210");
    console.log("  Code:   OMAA-P-TEST01");
    console.log("  KYC:    APPROVED (Active)");
    console.log("  Wallet: ₹2500.00");
    console.log(`  Categories linked: ${cats.length}`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
