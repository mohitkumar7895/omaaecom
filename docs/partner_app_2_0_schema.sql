-- ============================================================================
-- OMAA PARTNER APP 2.0 - CENTRAL MYSQL DATABASE MIGRATION SCHEMA
-- Target DB: Existing OMAA MySQL database (omaa_db)
-- Principle: Extends existing tables (bookings, warranties, categories,
--            rate_cards, rate_headings, services, service_zones, admins).
--            ZERO duplicate rate card tables.
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- 1. CENTRAL SUPER ADMIN CONFIGURATION (Section 5, 6, 9, 11, 16, 18, 19)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partner_system_settings (
  id INT PRIMARY KEY DEFAULT 1,
  lead_batch_size INT NOT NULL DEFAULT 3 COMMENT 'Number of eligible partners per lead dispatch wave (2-3+)',
  lead_accept_timeout_sec INT NOT NULL DEFAULT 120 COMMENT 'Acceptance timer in seconds (60-180s)',
  gps_verification_radius_m INT NOT NULL DEFAULT 200 COMMENT 'Allowed meters from customer GPS pin for selfie check-in',
  otp_expiry_minutes INT NOT NULL DEFAULT 15 COMMENT 'Admin job OTP expiry in minutes',
  default_service_warranty_days INT NOT NULL DEFAULT 45 COMMENT 'Default repair/service warranty days',
  default_parts_warranty_days INT NOT NULL DEFAULT 90 COMMENT 'Default spare parts warranty days',
  default_min_wallet_balance DECIMAL(10, 2) NOT NULL DEFAULT 500.00,
  allow_negative_wallet_balance BOOLEAN NOT NULL DEFAULT FALSE,
  max_negative_wallet_limit DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  google_review_qr_url VARCHAR(500) DEFAULT NULL COMMENT 'Uploaded OMAA official Google Review QR image URL',
  google_review_page_url VARCHAR(500) DEFAULT NULL COMMENT 'Official OMAA Google Review landing URL',
  provider_geocoding ENUM('MOCK', 'GOOGLE', 'NOMINATIM') NOT NULL DEFAULT 'MOCK',
  provider_face_liveness ENUM('MOCK', 'AWS_REKOGNITION', 'FACEPP') NOT NULL DEFAULT 'MOCK',
  provider_push ENUM('MOCK', 'FCM') NOT NULL DEFAULT 'MOCK',
  updated_by_admin_id INT DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT IGNORE INTO partner_system_settings (id) VALUES (1);

-- ----------------------------------------------------------------------------
-- 2. PARTNERS, REGISTRATION, KYC & DEVICES (Section 2, 6, 7)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partner_code VARCHAR(30) NOT NULL UNIQUE COMMENT 'e.g. OMAA-P-1001',
  full_name VARCHAR(255) NOT NULL,
  mobile VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(255) DEFAULT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  profile_photo_url VARCHAR(500) DEFAULT NULL COMMENT 'Reference photo for Face Matching',
  address TEXT NOT NULL,
  city VARCHAR(120) DEFAULT NULL,
  service_area VARCHAR(255) DEFAULT NULL,
  base_lat DECIMAL(10, 7) DEFAULT NULL,
  base_lng DECIMAL(10, 7) DEFAULT NULL,
  service_radius_km DECIMAL(6, 2) NOT NULL DEFAULT 15.00,
  experience_years VARCHAR(50) DEFAULT NULL,

  -- Emergency Contact
  emergency_contact_name VARCHAR(255) DEFAULT NULL,
  emergency_contact_phone VARCHAR(20) DEFAULT NULL,

  -- Bank Details
  bank_account_holder VARCHAR(255) DEFAULT NULL,
  bank_name VARCHAR(255) DEFAULT NULL,
  bank_branch VARCHAR(255) DEFAULT NULL,
  bank_account_number VARCHAR(100) DEFAULT NULL,
  bank_ifsc VARCHAR(30) DEFAULT NULL,
  cancelled_cheque_url VARCHAR(500) DEFAULT NULL,

  -- KYC & Activation (Active ONLY after Admin Verification)
  kyc_status ENUM('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED') NOT NULL DEFAULT 'PENDING',
  kyc_rejection_reason TEXT DEFAULT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by_admin_id INT DEFAULT NULL,
  verified_at DATETIME DEFAULT NULL,

  -- Live Availability & Capacity
  is_available BOOLEAN NOT NULL DEFAULT FALSE,
  max_daily_jobs INT NOT NULL DEFAULT 5,
  current_lat DECIMAL(10, 7) DEFAULT NULL,
  current_lng DECIMAL(10, 7) DEFAULT NULL,
  location_updated_at DATETIME DEFAULT NULL,

  -- Wallet & Performance Summary (Ledger is source of truth; cached here inside DB transactions)
  wallet_balance DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  min_wallet_balance_override DECIMAL(10, 2) DEFAULT NULL,
  rating_avg DECIMAL(3, 2) NOT NULL DEFAULT 5.00,
  total_ratings INT NOT NULL DEFAULT 0,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_partners_kyc_active (kyc_status, is_active, is_available),
  INDEX idx_partners_location (base_lat, base_lng)
);

CREATE TABLE IF NOT EXISTS partner_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partner_id INT NOT NULL,
  category_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_category (partner_id, category_id),
  INDEX idx_pc_category (category_id),
  CONSTRAINT fk_pc_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
  CONSTRAINT fk_pc_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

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
  INDEX idx_pdoc_partner (partner_id),
  CONSTRAINT fk_pdoc_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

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
  UNIQUE KEY uq_partner_fcm (partner_id, fcm_token(255)),
  INDEX idx_pdev_active (partner_id, is_active),
  CONSTRAINT fk_pdev_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 3. PARTNER AVAILABILITY & WEEKLY CALENDAR (Section 7)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partner_weekly_schedule (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partner_id INT NOT NULL,
  day_of_week TINYINT NOT NULL COMMENT '0=Sun, 1=Mon, ..., 6=Sat',
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  morning_slot BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'e.g. 09:00-12:00',
  afternoon_slot BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'e.g. 12:00-16:00',
  evening_slot BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'e.g. 16:00-20:00',
  custom_start_time TIME DEFAULT NULL,
  custom_end_time TIME DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_day (partner_id, day_of_week),
  CONSTRAINT fk_pws_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS partner_holidays (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partner_id INT NOT NULL,
  holiday_date DATE NOT NULL,
  reason VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_partner_holiday (partner_id, holiday_date),
  CONSTRAINT fk_ph_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 4. EXTEND EXISTING `bookings` TABLE (Sections 1, 4, 5, 9, 24)
--    Preserves all existing website columns & legacy working_status.
--    Note: Run idempotently via migration script checking INFORMATION_SCHEMA.
-- ----------------------------------------------------------------------------
ALTER TABLE bookings
  ADD COLUMN booking_source ENUM('WEBSITE', 'PHONE_ADMIN') NOT NULL DEFAULT 'WEBSITE',
  ADD COLUMN category_id INT DEFAULT NULL,
  ADD COLUMN customer_problem TEXT DEFAULT NULL,
  ADD COLUMN admin_instructions TEXT DEFAULT NULL,
  ADD COLUMN customer_lat DECIMAL(10, 7) DEFAULT NULL,
  ADD COLUMN customer_lng DECIMAL(10, 7) DEFAULT NULL,
  ADD COLUMN address_pin_verified BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN assigned_partner_id INT DEFAULT NULL,
  ADD COLUMN job_status ENUM(
    'NEW',
    'DISPATCHING',
    'ACCEPTED',
    'ON_THE_WAY',
    'ARRIVED',
    'SELFIE_VERIFIED',
    'OTP_VERIFIED',
    'DIAGNOSIS_DONE',
    'ESTIMATE_SUBMITTED',
    'ESTIMATE_APPROVED',
    'WORK_IN_PROGRESS',
    'WORK_COMPLETED',
    'PAYMENT_RECORDED',
    'CLOSED',
    'CANCELLED'
  ) NOT NULL DEFAULT 'NEW',
  ADD COLUMN accepted_at DATETIME DEFAULT NULL,
  ADD COLUMN arrived_at DATETIME DEFAULT NULL,
  ADD COLUMN selfie_verified_at DATETIME DEFAULT NULL,
  ADD COLUMN otp_verified_at DATETIME DEFAULT NULL,
  ADD COLUMN work_started_at DATETIME DEFAULT NULL,
  ADD COLUMN work_completed_at DATETIME DEFAULT NULL,
  ADD COLUMN cancelled_at DATETIME DEFAULT NULL,
  ADD COLUMN cancellation_reason TEXT DEFAULT NULL,
  ADD COLUMN created_by_admin_id INT DEFAULT NULL,
  ADD INDEX idx_bookings_job_status (job_status),
  ADD INDEX idx_bookings_partner (assigned_partner_id, job_status),
  ADD INDEX idx_bookings_schedule (booking_date, time_slot);

-- ----------------------------------------------------------------------------
-- 5. AUTOMATIC & MANUAL LEAD DISTRIBUTION (Sections 5, 6)
-- ----------------------------------------------------------------------------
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
  INDEX idx_ld_partner_status (partner_id, status, expires_at),
  CONSTRAINT fk_ld_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_ld_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 6. GPS + LIVE SELFIE + FACE MATCH + LIVENESS VERIFICATION (Sections 9, 10)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_selfie_verifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  partner_id INT NOT NULL,
  selfie_image_url VARCHAR(500) NOT NULL,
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
  INDEX idx_jsv_partner (partner_id),
  CONSTRAINT fk_jsv_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_jsv_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 7. ADMIN JOB OTP VERIFICATION (Section 11)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_otps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  partner_id INT NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  otp_display_admin VARCHAR(10) NOT NULL COMMENT 'Shown only in Super Admin panel so Admin can read it to Partner',
  generated_by_admin_id INT NOT NULL,
  expires_at DATETIME NOT NULL,
  is_used BOOLEAN NOT NULL DEFAULT FALSE,
  used_at DATETIME DEFAULT NULL,
  attempts INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_jotp_booking_partner (booking_id, partner_id, is_used),
  CONSTRAINT fk_jotp_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_jotp_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 8. JOB DIAGNOSIS, PHOTOS & CENTRAL RATE CARD ESTIMATES (Sections 8, 12, 13, 14)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS job_diagnoses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE,
  partner_id INT NOT NULL,
  diagnosis_notes TEXT NOT NULL,
  service_details TEXT DEFAULT NULL,
  work_notes TEXT DEFAULT NULL,
  completion_notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_jdiag_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_jdiag_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS job_media (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  partner_id INT NOT NULL,
  media_type ENUM('BEFORE_PHOTO', 'AFTER_PHOTO', 'SPARE_PART_PHOTO', 'PAYMENT_PROOF') NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  caption VARCHAR(255) DEFAULT NULL,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_jmed_booking_type (booking_id, media_type),
  CONSTRAINT fk_jmed_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_jmed_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS job_estimates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  partner_id INT NOT NULL,
  version_no INT NOT NULL DEFAULT 1,
  subtotal_services DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  subtotal_parts DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  subtotal_labour DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  additional_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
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
  INDEX idx_jest_booking (booking_id, status),
  CONSTRAINT fk_jest_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_jest_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS job_estimate_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  estimate_id INT NOT NULL,
  item_source ENUM('RATE_CARD', 'SERVICE', 'ADDITIONAL') NOT NULL,
  rate_card_id INT DEFAULT NULL COMMENT 'References central website rate_cards.id',
  service_id INT DEFAULT NULL COMMENT 'References central website services.id',
  item_name VARCHAR(255) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL COMMENT 'Server-locked from central rate_cards/services',
  labour_charge DECIMAL(10, 2) NOT NULL DEFAULT 0.00 COMMENT 'Server-locked from central rate_cards',
  line_total DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_jei_estimate (estimate_id),
  CONSTRAINT fk_jei_estimate FOREIGN KEY (estimate_id) REFERENCES job_estimates(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 9. INVOICES & CUSTOMER-TO-PARTNER PAYMENTS (Sections 14, 17)
-- ----------------------------------------------------------------------------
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
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_jinv_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_jinv_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE,
  CONSTRAINT fk_jinv_estimate FOREIGN KEY (estimate_id) REFERENCES job_estimates(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS job_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  invoice_id INT NOT NULL,
  partner_id INT NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  payment_mode ENUM('CASH', 'UPI', 'BANK_TRANSFER') NOT NULL,
  transaction_ref VARCHAR(150) DEFAULT NULL,
  proof_image_url VARCHAR(500) DEFAULT NULL,
  partner_marked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  admin_verification_status ENUM('PENDING', 'VERIFIED', 'DISPUTED') NOT NULL DEFAULT 'PENDING',
  verified_by_admin_id INT DEFAULT NULL,
  verified_at DATETIME DEFAULT NULL,
  admin_notes TEXT DEFAULT NULL,
  INDEX idx_jpay_booking (booking_id),
  INDEX idx_jpay_partner (partner_id),
  CONSTRAINT fk_jpay_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_jpay_invoice FOREIGN KEY (invoice_id) REFERENCES job_invoices(id) ON DELETE CASCADE,
  CONSTRAINT fk_jpay_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 10. COMMISSION RULES & PARTNER WALLET LEDGER (Sections 15, 16)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS commission_rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT DEFAULT NULL COMMENT 'NULL = Global fallback rule; non-NULL = Category-specific override',
  stage ENUM('LEAD_ACCEPTANCE', 'JOB_COMPLETION') NOT NULL,
  model ENUM('FIXED', 'PERCENTAGE', 'FIXED_PLUS_PERCENTAGE') NOT NULL DEFAULT 'FIXED',
  fixed_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  percentage_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by_admin_id INT DEFAULT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_comm_cat_stage (category_id, stage),
  CONSTRAINT fk_comm_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- Seed sensible global defaults (Admin configurable anytime)
INSERT IGNORE INTO commission_rules (category_id, stage, model, fixed_amount, percentage_rate, is_active)
VALUES
  (NULL, 'LEAD_ACCEPTANCE', 'FIXED', 50.00, 0.00, TRUE),
  (NULL, 'JOB_COMPLETION', 'PERCENTAGE', 0.00, 15.00, TRUE);

CREATE TABLE IF NOT EXISTS partner_wallet_transactions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  partner_id INT NOT NULL,
  booking_id INT DEFAULT NULL,
  txn_type ENUM(
    'RECHARGE',
    'ACCEPTANCE_COMMISSION',
    'COMPLETION_COMMISSION',
    'REFUND',
    'ADJUSTMENT_CREDIT',
    'ADJUSTMENT_DEBIT'
  ) NOT NULL,
  direction ENUM('CREDIT', 'DEBIT') NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  balance_before DECIMAL(12, 2) NOT NULL,
  balance_after DECIMAL(12, 2) NOT NULL,
  commission_rule_snapshot JSON DEFAULT NULL,
  reference_id VARCHAR(120) DEFAULT NULL,
  description VARCHAR(500) DEFAULT NULL,
  created_by_admin_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_pwt_partner_created (partner_id, created_at DESC),
  INDEX idx_pwt_booking (booking_id),
  CONSTRAINT fk_pwt_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 11. EXTEND EXISTING `warranties` TABLE (Section 19)
-- ----------------------------------------------------------------------------
ALTER TABLE warranties
  ADD COLUMN booking_id INT DEFAULT NULL,
  ADD COLUMN partner_id INT DEFAULT NULL,
  ADD COLUMN warranty_type ENUM('SERVICE', 'SPARE_PART') NOT NULL DEFAULT 'SERVICE',
  ADD COLUMN item_description VARCHAR(255) DEFAULT NULL,
  ADD INDEX idx_warranties_partner (partner_id),
  ADD INDEX idx_warranties_booking (booking_id);

-- ----------------------------------------------------------------------------
-- 12. COMPANY GOOGLE REVIEW QR & FEEDBACK LOGS (Section 18)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS company_review_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id INT NOT NULL,
  partner_id INT NOT NULL,
  qr_shown_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  customer_rating TINYINT DEFAULT NULL COMMENT '1-5 internal feedback rating',
  customer_feedback TEXT DEFAULT NULL,
  google_review_opened BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_crl_booking (booking_id),
  INDEX idx_crl_partner (partner_id),
  CONSTRAINT fk_crl_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_crl_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

-- ----------------------------------------------------------------------------
-- 13. NOTIFICATION CENTER & AUDIT LOGS (Sections 20, 23, Final Rules)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partner_notifications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  partner_id INT NOT NULL,
  booking_id INT DEFAULT NULL,
  category ENUM(
    'NEW_LEAD',
    'BOOKING_ACCEPTED',
    'BOOKING_RESCHEDULED',
    'BOOKING_CANCELLED',
    'OTP_VERIFICATION',
    'ESTIMATE_APPROVED',
    'WORK_COMPLETION',
    'COMMISSION_DEDUCTION',
    'WALLET_LOW_BALANCE',
    'ADMIN_ANNOUNCEMENT'
  ) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  data_json JSON DEFAULT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_pnotif_partner_read (partner_id, is_read, created_at DESC),
  CONSTRAINT fk_pnotif_partner FOREIGN KEY (partner_id) REFERENCES partners(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  actor_type ENUM('SUPER_ADMIN', 'ADMIN', 'PARTNER', 'SYSTEM', 'CUSTOMER') NOT NULL,
  actor_id INT DEFAULT NULL,
  action VARCHAR(120) NOT NULL COMMENT 'e.g. LEAD_ACCEPTED, SELFIE_VERIFIED, OTP_GENERATED, ESTIMATE_APPROVED, WALLET_DEBIT',
  entity_type VARCHAR(80) NOT NULL COMMENT 'e.g. booking, partner, estimate, wallet, settings',
  entity_id VARCHAR(80) NOT NULL,
  old_values JSON DEFAULT NULL,
  new_values JSON DEFAULT NULL,
  ip_address VARCHAR(64) DEFAULT NULL,
  user_agent VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_entity (entity_type, entity_id),
  INDEX idx_audit_actor (actor_type, actor_id, created_at DESC),
  INDEX idx_audit_action (action, created_at DESC)
);

SET FOREIGN_KEY_CHECKS = 1;
