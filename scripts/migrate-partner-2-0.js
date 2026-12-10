/**
 * Idempotent MySQL Migration Runner for OMAA Partner App 2.0
 * Safely creates all Partner 2.0 tables and adds missing columns to `bookings` and `warranties`
 * without touching or duplicating the central Rate Card (`rate_cards`, `rate_headings`, `categories`, `services`).
 */
const mysql = require("mysql2/promise");
require("dotenv").config();

async function columnExists(conn, dbName, tableName, columnName) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [dbName, tableName, columnName]
  );
  return rows[0].cnt > 0;
}

async function indexExists(conn, dbName, tableName, indexName) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS cnt FROM INFORMATION_SCHEMA.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [dbName, tableName, indexName]
  );
  return rows[0].cnt > 0;
}

async function addColumnIfMissing(conn, dbName, tableName, columnName, definition) {
  const exists = await columnExists(conn, dbName, tableName, columnName);
  if (!exists) {
    await conn.query(`ALTER TABLE \`${tableName}\` ADD COLUMN \`${columnName}\` ${definition}`);
    console.log(`  + Added ${tableName}.${columnName}`);
  }
}

async function addIndexIfMissing(conn, dbName, tableName, indexName, columnsSql) {
  const exists = await indexExists(conn, dbName, tableName, indexName);
  if (!exists) {
    await conn.query(`ALTER TABLE \`${tableName}\` ADD INDEX \`${indexName}\` (${columnsSql})`);
    console.log(`  + Added index ${tableName}.${indexName}`);
  }
}

async function runMigration() {
  const dbName = process.env.DB_NAME;
  if (!process.env.DB_HOST || !process.env.DB_USER || !dbName) {
    throw new Error("Missing DB_HOST, DB_USER, or DB_NAME in .env");
  }

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD || "",
    database: dbName,
    port: parseInt(process.env.DB_PORT || "3306", 10),
    connectTimeout: 30000,
    multipleStatements: false,
  });

  try {
    console.log(`Connected to MySQL database: ${dbName}`);

    // 1. Central Super Admin Configuration
    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_system_settings (
        id INT PRIMARY KEY DEFAULT 1,
        lead_batch_size INT NOT NULL DEFAULT 3,
        lead_accept_timeout_sec INT NOT NULL DEFAULT 120,
        gps_verification_radius_m INT NOT NULL DEFAULT 200,
        otp_expiry_minutes INT NOT NULL DEFAULT 15,
        default_service_warranty_days INT NOT NULL DEFAULT 45,
        default_parts_warranty_days INT NOT NULL DEFAULT 90,
        default_min_wallet_balance DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
        allow_negative_wallet_balance BOOLEAN NOT NULL DEFAULT FALSE,
        max_negative_wallet_limit DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        google_review_qr_url VARCHAR(500) DEFAULT NULL,
        google_review_page_url VARCHAR(500) DEFAULT NULL,
        provider_geocoding ENUM('MOCK', 'GOOGLE', 'NOMINATIM') NOT NULL DEFAULT 'MOCK',
        provider_face_liveness ENUM('MOCK', 'AWS_REKOGNITION', 'FACEPP') NOT NULL DEFAULT 'MOCK',
        provider_push ENUM('MOCK', 'FCM') NOT NULL DEFAULT 'MOCK',
        updated_by_admin_id INT DEFAULT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);
    await conn.query(`INSERT IGNORE INTO partner_system_settings (id) VALUES (1)`);
    await addColumnIfMissing(conn, dbName, "partner_system_settings", "visit_charge", "DECIMAL(10, 2) NOT NULL DEFAULT 149.00");

    // 2. Partners, Categories, Documents, Devices
    await conn.query(`
      CREATE TABLE IF NOT EXISTS partners (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partner_code VARCHAR(30) NOT NULL UNIQUE,
        full_name VARCHAR(255) NOT NULL,
        mobile VARCHAR(20) NOT NULL UNIQUE,
        email VARCHAR(255) DEFAULT NULL,
        password_hash VARCHAR(255) DEFAULT NULL,
        profile_photo_url VARCHAR(500) DEFAULT NULL,
        address TEXT NOT NULL,
        city VARCHAR(120) DEFAULT NULL,
        service_area VARCHAR(255) DEFAULT NULL,
        base_lat DECIMAL(10, 7) DEFAULT NULL,
        base_lng DECIMAL(10, 7) DEFAULT NULL,
        service_radius_km DECIMAL(6, 2) NOT NULL DEFAULT 15.00,
        experience_years VARCHAR(50) DEFAULT NULL,
        emergency_contact_name VARCHAR(255) DEFAULT NULL,
        emergency_contact_phone VARCHAR(20) DEFAULT NULL,
        bank_account_holder VARCHAR(255) DEFAULT NULL,
        bank_name VARCHAR(255) DEFAULT NULL,
        bank_branch VARCHAR(255) DEFAULT NULL,
        bank_account_number VARCHAR(100) DEFAULT NULL,
        bank_ifsc VARCHAR(30) DEFAULT NULL,
        cancelled_cheque_url VARCHAR(500) DEFAULT NULL,
        kyc_status ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'PENDING',
        kyc_rejection_reason TEXT DEFAULT NULL,
        is_active BOOLEAN NOT NULL DEFAULT FALSE,
        verified_by_admin_id INT DEFAULT NULL,
        verified_at DATETIME DEFAULT NULL,
        is_available BOOLEAN NOT NULL DEFAULT FALSE,
        max_daily_jobs INT NOT NULL DEFAULT 5,
        current_lat DECIMAL(10, 7) DEFAULT NULL,
        current_lng DECIMAL(10, 7) DEFAULT NULL,
        location_updated_at DATETIME DEFAULT NULL,
        wallet_balance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
        min_wallet_balance_override DECIMAL(10, 2) DEFAULT NULL,
        rating_avg DECIMAL(3, 2) NOT NULL DEFAULT 5.00,
        total_ratings INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_partners_kyc_active (kyc_status, is_active, is_available),
        INDEX idx_partners_location (base_lat, base_lng)
      )
    `);

    // Ensure Partner 2.0 columns exist even if an older `partners` table already existed
    console.log("Checking partners table extensions...");
    await conn.query(`ALTER TABLE partners MODIFY COLUMN name VARCHAR(255) NOT NULL DEFAULT ''`).catch(() => {});
    await conn.query(`ALTER TABLE partners MODIFY COLUMN password_hash VARCHAR(255) NOT NULL DEFAULT ''`).catch(() => {});
    await addColumnIfMissing(conn, dbName, "partners", "partner_code", "VARCHAR(30) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "full_name", "VARCHAR(255) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "profile_photo_url", "LONGTEXT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "address", "TEXT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "city", "VARCHAR(120) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "service_area", "VARCHAR(255) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "base_lat", "DECIMAL(10, 7) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "base_lng", "DECIMAL(10, 7) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "service_radius_km", "DECIMAL(6, 2) NOT NULL DEFAULT 15.00");
    await addColumnIfMissing(conn, dbName, "partners", "experience_years", "VARCHAR(50) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "emergency_contact_name", "VARCHAR(255) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "emergency_contact_phone", "VARCHAR(20) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "bank_account_holder", "VARCHAR(255) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "bank_branch", "VARCHAR(255) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "bank_account_number", "VARCHAR(100) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "bank_ifsc", "VARCHAR(30) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "cancelled_cheque_url", "LONGTEXT DEFAULT NULL");
    await conn.query(`ALTER TABLE partners MODIFY COLUMN kyc_status ENUM('PENDING','UNDER_REVIEW','APPROVED','REJECTED','SUSPENDED','Pending','Submitted','Verified','Rejected') NOT NULL DEFAULT 'PENDING'`).catch(() => {});
    await addColumnIfMissing(conn, dbName, "partners", "kyc_rejection_reason", "TEXT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "is_active", "BOOLEAN NOT NULL DEFAULT FALSE");
    await addColumnIfMissing(conn, dbName, "partners", "verified_by_admin_id", "INT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "verified_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "is_available", "BOOLEAN NOT NULL DEFAULT FALSE");
    await addColumnIfMissing(conn, dbName, "partners", "max_daily_jobs", "INT NOT NULL DEFAULT 5");
    await addColumnIfMissing(conn, dbName, "partners", "current_lat", "DECIMAL(10, 7) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "current_lng", "DECIMAL(10, 7) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "location_updated_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "wallet_balance", "DECIMAL(12, 2) NOT NULL DEFAULT 0.00");
    await addColumnIfMissing(conn, dbName, "partners", "min_wallet_balance_override", "DECIMAL(10, 2) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "partners", "total_ratings", "INT NOT NULL DEFAULT 0");
    await conn.query(`UPDATE partners SET full_name = COALESCE(full_name, name), partner_code = COALESCE(partner_code, CONCAT('OMAA-P-', id)) WHERE full_name IS NULL OR partner_code IS NULL`).catch(() => {});
    await conn.query(`ALTER TABLE partner_documents MODIFY COLUMN file_url LONGTEXT NOT NULL`).catch(() => {});

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_login_otps (
        id INT AUTO_INCREMENT PRIMARY KEY,
        mobile VARCHAR(20) NOT NULL,
        otp_code VARCHAR(10) NOT NULL,
        expires_at DATETIME NOT NULL,
        is_used BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_plogin_mobile (mobile, is_used, expires_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partner_id INT NOT NULL,
        category_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_partner_category (partner_id, category_id),
        INDEX idx_pc_category (category_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partner_id INT NOT NULL,
        doc_type ENUM('AADHAAR_FRONT', 'AADHAAR_BACK', 'PAN', 'DRIVING_LICENSE', 'POLICE_VERIFICATION', 'SKILL_CERTIFICATE', 'OTHER') NOT NULL,
        doc_number VARCHAR(100) DEFAULT NULL,
        file_url VARCHAR(500) NOT NULL,
        status ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
        rejection_reason TEXT DEFAULT NULL,
        verified_by_admin_id INT DEFAULT NULL,
        verified_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pdoc_partner (partner_id)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_devices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partner_id INT NOT NULL,
        fcm_token VARCHAR(512) NOT NULL,
        platform ENUM('ANDROID', 'IOS') NOT NULL,
        device_id VARCHAR(255) DEFAULT NULL,
        app_version VARCHAR(30) DEFAULT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pdev_active (partner_id, is_active)
      )
    `);

    // 3. Availability & Holidays
    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_weekly_schedule (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partner_id INT NOT NULL,
        day_of_week TINYINT NOT NULL,
        is_available BOOLEAN NOT NULL DEFAULT TRUE,
        morning_slot BOOLEAN NOT NULL DEFAULT TRUE,
        afternoon_slot BOOLEAN NOT NULL DEFAULT TRUE,
        evening_slot BOOLEAN NOT NULL DEFAULT TRUE,
        custom_start_time TIME DEFAULT NULL,
        custom_end_time TIME DEFAULT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_partner_day (partner_id, day_of_week)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_holidays (
        id INT AUTO_INCREMENT PRIMARY KEY,
        partner_id INT NOT NULL,
        holiday_date DATE NOT NULL,
        reason VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_partner_holiday (partner_id, holiday_date)
      )
    `);

    // 4. Extend existing bookings table safely
    console.log("Checking bookings table extensions...");
    await addColumnIfMissing(conn, dbName, "bookings", "booking_source", "ENUM('WEBSITE', 'PHONE_ADMIN') NOT NULL DEFAULT 'WEBSITE'");
    await addColumnIfMissing(conn, dbName, "bookings", "category_id", "INT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "customer_problem", "TEXT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "admin_instructions", "TEXT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "customer_lat", "DECIMAL(10, 7) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "customer_lng", "DECIMAL(10, 7) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "address_pin_verified", "BOOLEAN NOT NULL DEFAULT FALSE");
    await addColumnIfMissing(conn, dbName, "bookings", "assigned_partner_id", "INT DEFAULT NULL");
    await addColumnIfMissing(
      conn,
      dbName,
      "bookings",
      "job_status",
      "ENUM('NEW','DISPATCHING','ACCEPTED','ON_THE_WAY','ARRIVED','SELFIE_VERIFIED','OTP_VERIFIED','DIAGNOSIS_DONE','ESTIMATE_SUBMITTED','ESTIMATE_APPROVED','WORK_IN_PROGRESS','WORK_COMPLETED','PAYMENT_RECORDED','CLOSED','CANCELLED') NOT NULL DEFAULT 'NEW'"
    );
    await addColumnIfMissing(conn, dbName, "bookings", "accepted_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "arrived_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "selfie_verified_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "otp_verified_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "work_started_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "work_completed_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "cancelled_at", "DATETIME DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "cancellation_reason", "TEXT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "bookings", "created_by_admin_id", "INT DEFAULT NULL");

    await addIndexIfMissing(conn, dbName, "bookings", "idx_bookings_job_status", "job_status");
    await addIndexIfMissing(conn, dbName, "bookings", "idx_bookings_partner", "assigned_partner_id, job_status");

    // 5. Lead Dispatches
    await conn.query(`
      CREATE TABLE IF NOT EXISTS lead_dispatches (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        partner_id INT NOT NULL,
        batch_no INT NOT NULL DEFAULT 1,
        dispatch_type ENUM('AUTO', 'MANUAL') NOT NULL DEFAULT 'AUTO',
        status ENUM('PENDING', 'ACCEPTED', 'REJECTED', 'TIMEOUT', 'EXPIRED_TAKEN', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
        expires_at DATETIME NOT NULL,
        sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        delivered_at DATETIME DEFAULT NULL,
        responded_at DATETIME DEFAULT NULL,
        rejection_reason VARCHAR(255) DEFAULT NULL,
        push_status ENUM('QUEUED', 'SENT', 'DELIVERED', 'FAILED') NOT NULL DEFAULT 'QUEUED',
        push_message_id VARCHAR(255) DEFAULT NULL,
        created_by_admin_id INT DEFAULT NULL,
        INDEX idx_ld_booking_status (booking_id, status),
        INDEX idx_ld_partner_status (partner_id, status, expires_at)
      )
    `);

    // 6. Selfie & Face Verification
    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_selfie_verifications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        partner_id INT NOT NULL,
        selfie_image_url LONGTEXT NOT NULL,
        capture_source ENUM('LIVE_CAMERA') NOT NULL DEFAULT 'LIVE_CAMERA',
        captured_lat DECIMAL(10, 7) NOT NULL,
        captured_lng DECIMAL(10, 7) NOT NULL,
        customer_lat DECIMAL(10, 7) NOT NULL,
        customer_lng DECIMAL(10, 7) NOT NULL,
        distance_meters DECIMAL(10, 2) NOT NULL,
        allowed_radius_meters INT NOT NULL,
        gps_verified BOOLEAN NOT NULL DEFAULT FALSE,
        face_match_score DECIMAL(5, 2) DEFAULT NULL,
        face_matched BOOLEAN NOT NULL DEFAULT FALSE,
        liveness_score DECIMAL(5, 2) DEFAULT NULL,
        liveness_passed BOOLEAN NOT NULL DEFAULT FALSE,
        provider_name VARCHAR(50) NOT NULL DEFAULT 'MOCK',
        provider_raw_json JSON DEFAULT NULL,
        status ENUM('PASSED', 'FAILED') NOT NULL,
        failure_reason VARCHAR(255) DEFAULT NULL,
        captured_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_jsv_booking (booking_id, status),
        INDEX idx_jsv_partner (partner_id)
      )
    `);

    // 7. Admin Job OTPs
    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_otps (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        partner_id INT NOT NULL,
        otp_hash VARCHAR(255) NOT NULL,
        otp_display_admin VARCHAR(10) NOT NULL,
        generated_by_admin_id INT NOT NULL,
        expires_at DATETIME NOT NULL,
        is_used BOOLEAN NOT NULL DEFAULT FALSE,
        used_at DATETIME DEFAULT NULL,
        attempts INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_jotp_booking_partner (booking_id, partner_id, is_used)
      )
    `);

    // 8. Diagnosis, Media, Estimates
    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_diagnoses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL UNIQUE,
        partner_id INT NOT NULL,
        diagnosis_notes TEXT NOT NULL,
        service_details TEXT DEFAULT NULL,
        work_notes TEXT DEFAULT NULL,
        completion_notes TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_media (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        partner_id INT NOT NULL,
        media_type ENUM('BEFORE_PHOTO', 'AFTER_PHOTO', 'SPARE_PART_PHOTO', 'PAYMENT_PROOF') NOT NULL,
        file_url LONGTEXT NOT NULL,
        caption VARCHAR(255) DEFAULT NULL,
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_jmed_booking_type (booking_id, media_type)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_estimates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        partner_id INT NOT NULL,
        version_no INT NOT NULL DEFAULT 1,
        subtotal_services DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        subtotal_parts DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        subtotal_labour DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        additional_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        additional_charges_note VARCHAR(255) DEFAULT NULL,
        gst_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        status ENUM('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'SUPERSEDED') NOT NULL DEFAULT 'DRAFT',
        submitted_at DATETIME DEFAULT NULL,
        approved_by_admin_id INT DEFAULT NULL,
        approved_at DATETIME DEFAULT NULL,
        customer_approval_note VARCHAR(255) DEFAULT NULL,
        rejection_reason TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_jest_booking (booking_id, status)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_estimate_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        estimate_id INT NOT NULL,
        item_source ENUM('RATE_CARD', 'SERVICE', 'ADDITIONAL') NOT NULL,
        rate_card_id INT DEFAULT NULL,
        service_id INT DEFAULT NULL,
        item_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL DEFAULT 1,
        unit_price DECIMAL(10, 2) NOT NULL,
        labour_charge DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        line_total DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_jei_estimate (estimate_id)
      )
    `);

    // 9. Invoices & Payments
    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_invoices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        invoice_number VARCHAR(50) NOT NULL UNIQUE,
        booking_id INT NOT NULL UNIQUE,
        partner_id INT NOT NULL,
        estimate_id INT NOT NULL,
        subtotal DECIMAL(10, 2) NOT NULL,
        gst_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
        gst_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        total_amount DECIMAL(10, 2) NOT NULL,
        issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS job_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        invoice_id INT NOT NULL,
        partner_id INT NOT NULL,
        amount DECIMAL(10, 2) NOT NULL,
        payment_mode ENUM('CASH', 'UPI', 'BANK_TRANSFER') NOT NULL,
        transaction_ref VARCHAR(150) DEFAULT NULL,
        proof_image_url LONGTEXT DEFAULT NULL,
        partner_marked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        admin_verification_status ENUM('PENDING', 'VERIFIED', 'DISPUTED') NOT NULL DEFAULT 'PENDING',
        verified_by_admin_id INT DEFAULT NULL,
        verified_at DATETIME DEFAULT NULL,
        admin_notes TEXT DEFAULT NULL,
        INDEX idx_jpay_booking (booking_id),
        INDEX idx_jpay_partner (partner_id)
      )
    `);

    // 10. Commission Rules & Partner Wallet Ledger
    await conn.query(`
      CREATE TABLE IF NOT EXISTS commission_rules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category_id INT DEFAULT NULL,
        stage ENUM('LEAD_ACCEPTANCE', 'JOB_COMPLETION') NOT NULL,
        model ENUM('FIXED', 'PERCENTAGE', 'FIXED_PLUS_PERCENTAGE') NOT NULL DEFAULT 'FIXED',
        fixed_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        percentage_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        updated_by_admin_id INT DEFAULT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uq_comm_cat_stage (category_id, stage)
      )
    `);

    const [existingGlobalRules] = await conn.query(
      `SELECT stage FROM commission_rules WHERE category_id IS NULL`
    );
    const stages = new Set(existingGlobalRules.map((r) => r.stage));
    if (!stages.has("LEAD_ACCEPTANCE")) {
      await conn.query(
        `INSERT INTO commission_rules (category_id, stage, model, fixed_amount, percentage_rate, is_active)
         VALUES (NULL, 'LEAD_ACCEPTANCE', 'FIXED', 50.00, 0.00, TRUE)`
      );
    }
    if (!stages.has("JOB_COMPLETION")) {
      await conn.query(
        `INSERT INTO commission_rules (category_id, stage, model, fixed_amount, percentage_rate, is_active)
         VALUES (NULL, 'JOB_COMPLETION', 'PERCENTAGE', 0.00, 15.00, TRUE)`
      );
    }

    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_wallet_transactions (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        partner_id INT NOT NULL,
        booking_id INT DEFAULT NULL,
        txn_type ENUM('RECHARGE','ACCEPTANCE_COMMISSION','COMPLETION_COMMISSION','REFUND','ADJUSTMENT_CREDIT','ADJUSTMENT_DEBIT') NOT NULL,
        direction ENUM('CREDIT', 'DEBIT') NOT NULL,
        amount DECIMAL(12, 2) NOT NULL,
        balance_before DECIMAL(12, 2) NOT NULL,
        balance_after DECIMAL(12, 2) NOT NULL,
        commission_rule_snapshot JSON DEFAULT NULL,
        reference_id VARCHAR(120) DEFAULT NULL,
        description VARCHAR(500) DEFAULT NULL,
        created_by_admin_id INT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pwt_partner_created (partner_id, created_at),
        INDEX idx_pwt_booking (booking_id)
      )
    `);

    // 11. Extend warranties table safely
    console.log("Checking warranties table extensions...");
    await addColumnIfMissing(conn, dbName, "warranties", "booking_id", "INT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "warranties", "partner_id", "INT DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "warranties", "warranty_type", "ENUM('SERVICE', 'SPARE_PART') NOT NULL DEFAULT 'SERVICE'");
    await addColumnIfMissing(conn, dbName, "warranties", "item_description", "VARCHAR(255) DEFAULT NULL");
    await addIndexIfMissing(conn, dbName, "warranties", "idx_warranties_partner", "partner_id");
    await addIndexIfMissing(conn, dbName, "warranties", "idx_warranties_booking", "booking_id");

    // 12. Company Review QR Logs
    await conn.query(`
      CREATE TABLE IF NOT EXISTS company_review_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        booking_id INT NOT NULL,
        partner_id INT NOT NULL,
        qr_shown_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        customer_rating TINYINT DEFAULT NULL,
        customer_feedback TEXT DEFAULT NULL,
        google_review_opened BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_crl_booking (booking_id),
        INDEX idx_crl_partner (partner_id)
      )
    `);

    // 13. Notification Center & Audit Logs
    await conn.query(`
      CREATE TABLE IF NOT EXISTS partner_notifications (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        partner_id INT NOT NULL,
        booking_id INT DEFAULT NULL,
        category ENUM('NEW_LEAD','BOOKING_ACCEPTED','BOOKING_RESCHEDULED','BOOKING_CANCELLED','OTP_VERIFICATION','ESTIMATE_APPROVED','WORK_COMPLETION','COMMISSION_DEDUCTION','WALLET_LOW_BALANCE','ADMIN_ANNOUNCEMENT') NOT NULL,
        title VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        data_json JSON DEFAULT NULL,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        read_at DATETIME DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_pnotif_partner_read (partner_id, is_read, created_at)
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        actor_type ENUM('SUPER_ADMIN', 'ADMIN', 'PARTNER', 'SYSTEM', 'CUSTOMER') NOT NULL,
        actor_id INT DEFAULT NULL,
        action VARCHAR(120) NOT NULL,
        entity_type VARCHAR(80) NOT NULL,
        entity_id VARCHAR(80) NOT NULL,
        old_values JSON DEFAULT NULL,
        new_values JSON DEFAULT NULL,
        ip_address VARCHAR(64) DEFAULT NULL,
        user_agent VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_audit_entity (entity_type, entity_id),
        INDEX idx_audit_actor (actor_type, actor_id, created_at),
        INDEX idx_audit_action (action, created_at)
      )
    `);

    await conn.query(`ALTER TABLE audit_logs MODIFY COLUMN actor_type ENUM('SUPER_ADMIN','ADMIN','PARTNER','SYSTEM','CUSTOMER','system','customer','partner','admin') NOT NULL DEFAULT 'SYSTEM'`).catch(() => {});
    await addColumnIfMissing(conn, dbName, "audit_logs", "old_values", "JSON DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "audit_logs", "new_values", "JSON DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "audit_logs", "ip_address", "VARCHAR(64) DEFAULT NULL");
    await addColumnIfMissing(conn, dbName, "audit_logs", "user_agent", "VARCHAR(255) DEFAULT NULL");

    console.log("OMAA Partner App 2.0 migration completed successfully.");
  } finally {
    await conn.end();
  }
}

runMigration().catch((err) => {
  console.error("Migration failed:", err.message);
  process.exit(1);
});
