import pool from "@/lib/db";

export async function ensureMonthlyAvailabilityTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS partner_monthly_availability (
      id INT AUTO_INCREMENT PRIMARY KEY,
      partner_id INT NOT NULL,
      avail_date DATE NOT NULL,
      status ENUM('AVAILABLE','UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE',
      morning_slot TINYINT(1) NOT NULL DEFAULT 1,
      afternoon_slot TINYINT(1) NOT NULL DEFAULT 1,
      evening_slot TINYINT(1) NOT NULL DEFAULT 1,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_partner_date (partner_id, avail_date),
      INDEX idx_avail_date (avail_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS partner_availability_submissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      partner_id INT NOT NULL,
      month_ym VARCHAR(7) NOT NULL,
      submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_partner_month (partner_id, month_ym)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
}
