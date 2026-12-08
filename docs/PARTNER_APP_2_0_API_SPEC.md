# OMAA Partner App 2.0 – Central Backend API Specification

**Base URL:** `/api` (hosted inside the unified Next.js Central Backend `omaaecom`)  
**Mobile Client:** React Native (Expo) – Android & iOS  
**Admin Client:** Next.js Super Admin Panel (`/admin/**`)

---

## 1. Security, Auth & Privacy Rules (Mandatory Across All Endpoints)

1. **Partner Authentication (`/api/partner/**`)**
   - Uses `Authorization: Bearer <access_token>` (HS256 JWT signed with `PARTNER_JWT_SECRET`, 12h expiry) + refresh token rotation.
   - Middleware enforces `partner.kyc_status === 'APPROVED' && partner.is_active === true` on all operational endpoints (leads, jobs, wallet, rate card). Unverified partners can only access `/api/partner/auth/*`, `/api/partner/profile`, and `/api/partner/kyc/*`.
2. **Super Admin Authentication (`/api/admin/**`)**
   - **Audit Fix:** Every `/api/admin/**` route must verify `admin_token` cookie (or Bearer token) via a shared `requireAdmin(req)` guard and check role (`SUPER_ADMIN` / `ADMIN`).
3. **Zero Customer Phone Exposure (Strict Privacy DTO)**
   - A shared serializer `toPartnerBookingDTO(row)` strips `mobile`, `customer_phone`, `user_email`, and any phone numbers from every `/api/partner/**` response.
   - Partner receives only: `booking_id`, `order_id`, `customer_name`, `service_category`, `address`, `customer_lat`, `customer_lng`, `booking_date`, `time_slot`, `customer_problem`, `admin_instructions`, `job_status`.
4. **Server-Side Workflow Gate Enforcement**
   - State transitions are validated strictly on the server (never trusted from the mobile client). Violating the sequence returns `409 Conflict` with `{ code: "WORKFLOW_GATE_BLOCKED", required_state: "..." }`.
5. **Audit Logging**
   - All state-changing actions write to `audit_logs` (`actor_type`, `actor_id`, `action`, `entity_type`, `entity_id`, `old_values`, `new_values`, `ip_address`).

---

## 2. Partner Authentication, Registration & KYC

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/partner/auth/register` | Register new partner (Full Name, Mobile, Address, Service Categories, Experience, Service Area, Emergency Contact, Bank Details, Profile Photo). Creates `partners` (`kyc_status='PENDING'`, `is_active=false`). |
| `POST` | `/api/partner/auth/send-otp` | Send login OTP to registered partner mobile (in `MOCK` mode returns test OTP in dev logs). |
| `POST` | `/api/partner/auth/verify-otp` | Verify OTP & issue `{ accessToken, refreshToken, partner }`. |
| `POST` | `/api/partner/auth/device-token` | Register/update Expo/FCM push token (`fcm_token`, `platform: 'ANDROID' \| 'IOS'`, `device_id`). |
| `POST` | `/api/partner/kyc/documents` | Upload identity documents (`AADHAAR_FRONT`, `AADHAAR_BACK`, `PAN`, `CANCELLED_CHEQUE`, etc.). |
| `GET` | `/api/partner/profile` | Fetch partner profile, KYC status, categories, bank summary, and rating. |

---

## 3. Partner Dashboard & Availability Calendar

### `GET /api/partner/dashboard`
Returns all 12 required dashboard metrics in a single call:
```json
{
  "total_leads": 48,
  "new_leads": 2,
  "accepted_jobs": 5,
  "todays_jobs": 3,
  "pending_jobs": 2,
  "completed_jobs": 39,
  "rejected_leads": 7,
  "total_earnings": 64500.00,
  "acceptance_commission_paid": 2200.00,
  "completion_commission_paid": 9675.00,
  "wallet_balance": 1450.00,
  "min_wallet_balance": 500.00,
  "low_balance_alert": false,
  "partner_rating": 4.85,
  "is_available": true
}
```

### Availability & Calendar
| Method | Endpoint | Purpose |
|---|---|---|
| `PATCH` | `/api/partner/availability/toggle` | Set `{ is_available: boolean, current_lat?, current_lng? }`. |
| `GET` | `/api/partner/availability/calendar` | Returns weekly schedule (`morning_slot`, `afternoon_slot`, `evening_slot`, custom times), `max_daily_jobs`, upcoming `partner_holidays`, and `already_booked_slots`. |
| `PUT` | `/api/partner/availability/calendar` | Update weekly slots and `max_daily_jobs`. |
| `POST` | `/api/partner/availability/holidays` | Add holiday date (`{ holiday_date, reason }`). |
| `DELETE` | `/api/partner/availability/holidays/:id` | Remove holiday date. |

---

## 4. Central Rate Card (Read-Only for Partner)

### `GET /api/partner/rate-card?category_id=&search=`
- Reads directly from existing central tables: `categories`, `rate_headings`, `rate_cards`, and `services`.
- Partner has **zero write/edit endpoints** for rates.
- Returns structured groups by Category → Heading → Spare Parts (`price`, `labour_charges`) + Services (`selling_price`).

---

## 5. Leads & Automatic Distribution (Bell + Push + Timer)

### Push Notification Payload (FCM High Priority)
Sent to `2–3` (admin-configurable `lead_batch_size`) eligible partners matching:
`kyc_status='APPROVED'` + `is_active=1` + `is_available=1` + category match + GPS radius match + calendar slot available + daily job count `< max_daily_jobs` + wallet balance check.

```json
{
  "notification": {
    "title": "New OMAA Service Lead!",
    "body": "AC Repair • Sector 62, Noida • Today 2:00 PM - 4:00 PM"
  },
  "android": {
    "priority": "high",
    "notification": {
      "channel_id": "omaa_lead_bell",
      "sound": "lead_bell.wav"
    }
  },
  "apns": {
    "payload": {
      "aps": {
        "sound": "lead_bell.caf",
        "interruption-level": "time-sensitive"
      }
    }
  },
  "data": {
    "type": "NEW_LEAD",
    "dispatch_id": "901",
    "booking_id": "412",
    "expires_at": "2026-12-06T16:30:00Z",
    "timeout_sec": "120"
  }
}
```

### Lead Endpoints
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/partner/leads?tab=new\|accepted\|rejected` | List leads (Privacy DTO applied). |
| `POST` | `/api/partner/leads/:dispatchId/delivered` | Acknowledge push notification receipt (`delivered_at`). |
| `POST` | `/api/partner/leads/:dispatchId/accept` | **Atomic DB Transaction (`SELECT ... FOR UPDATE`):** Verifies dispatch is `PENDING` and not expired, booking not yet assigned, and partner wallet meets minimum/negative-balance policy. Assigns `bookings.assigned_partner_id`, marks all sibling dispatches `EXPIRED_TAKEN`, deducts **Acceptance Commission** into `partner_wallet_transactions`, sets `job_status='ACCEPTED'`. |
| `POST` | `/api/partner/leads/:dispatchId/reject` | Marks dispatch `REJECTED`, logs reason, and triggers next eligible partner if all in current wave rejected. |

*Timeout Worker (`POST /api/internal/dispatch/process-timeouts` triggered by cron/scheduler every 15s):* Marks expired `PENDING` dispatches as `TIMEOUT` and dispatches the next batch of eligible partners automatically.

---

## 6. Strict Gated Job Execution Workflow

| Step | Method & Endpoint | Gate / Server Validation | State Transition |
|---|---|---|---|
| **List Jobs** | `GET /api/partner/jobs?tab=my\|pending\|completed\|cancelled\|history` | Partner owns booking. Privacy DTO strips customer mobile. | — |
| **Job Detail** | `GET /api/partner/jobs/:bookingId` | Partner owns booking. Returns GPS coords for Maps navigation, problem, admin instructions, diagnosis, estimate, media. | — |
| **1. Arrive** | `POST /api/partner/jobs/:bookingId/arrive` | Requires `ACCEPTED` or `ON_THE_WAY`. | `→ ARRIVED` |
| **2. Live Selfie + GPS + Face + Liveness** | `POST /api/partner/jobs/:bookingId/verify-selfie` | Multipart/JSON with `capture_source='LIVE_CAMERA'` (rejects gallery), `captured_lat`, `captured_lng`, live selfie image. Checks Haversine distance `<= gps_verification_radius_m`, calls pluggable `FaceLivenessProvider.verify(selfie, partner.profile_photo_url)`. Logs every attempt to `job_selfie_verifications`. | `→ SELFIE_VERIFIED` (only if GPS + Face + Liveness all pass) |
| **3. Request Admin OTP** | `POST /api/partner/jobs/:bookingId/request-otp` | **Blocked** unless `job_status === 'SELFIE_VERIFIED'`. Notifies Super Admin panel to generate & relay OTP. | — |
| **4. Verify Admin OTP** | `POST /api/partner/jobs/:bookingId/verify-otp` | Validates `{ otp }` against `job_otps` (`booking_id`, `partner_id`, `!is_used`, `expires_at > NOW()`). Marks `is_used = true`. | `→ OTP_VERIFIED` (Job Open!) |
| **5. Diagnosis & Before Photos** | `POST /api/partner/jobs/:bookingId/diagnosis` & `POST /api/partner/jobs/:bookingId/media` | **Blocked** unless `job_status >= 'OTP_VERIFIED'`. Saves diagnosis notes, work notes, before-service photos. | `→ DIAGNOSIS_DONE` |
| **6. Generate Estimate** | `POST /api/partner/jobs/:bookingId/estimate` | **Blocked** unless `job_status >= 'OTP_VERIFIED'`. Accepts `{ items: [{ item_source, rate_card_id?, service_id?, quantity }], additional_charges_note?, additional_charges? }`. **Server looks up official `price` and `labour_charges` from `rate_cards`/`services` — client cannot supply or override prices.** Submits to Admin for Customer Approval. | `→ ESTIMATE_SUBMITTED` |
| **7. Start Work** | `POST /api/partner/jobs/:bookingId/start-work` | **Blocked** unless `job_status === 'ESTIMATE_APPROVED'`. | `→ WORK_IN_PROGRESS` |
| **8. Complete Work** | `POST /api/partner/jobs/:bookingId/complete-work` | Requires `WORK_IN_PROGRESS`, at least 1 `AFTER_PHOTO`, and `completion_notes`. Inside a DB transaction: creates `job_invoices`, computes & deducts **Completion Commission** from `partners.wallet_balance` + `partner_wallet_transactions`, auto-creates `warranties` (default 45d Service + 90d Spare Parts if parts used), syncs `bookings.working_status='Completed'`. | `→ WORK_COMPLETED` |
| **9. Record Payment** | `POST /api/partner/jobs/:bookingId/payment` | Partner submits `{ payment_mode: 'CASH' \| 'UPI' \| 'BANK_TRANSFER', amount, transaction_ref?, proof_image_url? }`. | `→ PAYMENT_RECORDED` |
| **10. Company Review QR** | `GET /api/partner/review-qr` & `POST /api/partner/jobs/:bookingId/review-log` | Returns official OMAA Google Review QR URL from `partner_system_settings`; logs QR shown & optional customer feedback. | `→ CLOSED` |

---

## 7. Partner Wallet, Earnings, Warranties & Notifications

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/partner/wallet` | Current balance, minimum balance, low-balance flag, and paginated `partner_wallet_transactions` ledger. |
| `GET` | `/api/partner/earnings?from=&to=` | Earnings summary, acceptance vs completion commission breakdown, invoice list. |
| `GET` | `/api/partner/warranties` | Partner's completed job warranty history (Service 45d & Spare Parts 90d). |
| `GET` | `/api/partner/notifications` | Paginated notifications across all 10 categories. |
| `PATCH` | `/api/partner/notifications/:id/read` | Mark notification read. |

---

## 8. Super Admin Control APIs (`/api/admin/partner-ops/**`)

| Module | Method & Endpoint | Capabilities |
|---|---|---|
| **Manual Phone Booking** | `POST /api/admin/partner-ops/bookings/manual` | Create Google Business Profile phone booking (`booking_source='PHONE_ADMIN'`), geocode address, set `customer_problem` & `admin_instructions`, optionally auto-dispatch immediately. |
| **GPS Pin Correction** | `PATCH /api/admin/partner-ops/bookings/:id/location` | Correct `customer_lat` / `customer_lng`, set `address_pin_verified = true`. |
| **Lead Dispatch & Manual Assign** | `POST /api/admin/partner-ops/bookings/:id/dispatch` | Trigger auto-dispatch wave or `MANUAL` assign to a specific partner. |
| **Partner KYC & Management** | `GET /api/admin/partner-ops/partners`, `PATCH /api/admin/partner-ops/partners/:id/kyc` | Approve/Reject KYC documents, activate/suspend partner, view full profile & performance. |
| **Selfie & Liveness Records** | `GET /api/admin/partner-ops/selfie-verifications` | Inspect live selfie photo vs registered photo, GPS distance, face match & liveness scores. |
| **Admin OTP Generation** | `POST /api/admin/partner-ops/bookings/:id/generate-otp` | Only allowed after `SELFIE_VERIFIED`. Generates one-time 6-digit OTP linked to `booking_id` + `partner_id` with configurable expiry; displays to Admin to read to Partner. |
| **Estimate Approval** | `POST /api/admin/partner-ops/estimates/:id/decision` | `APPROVE` (after customer confirmation → unlocks Work Start) or `REJECT` (with reason → Partner revises). |
| **Payment Verification** | `PATCH /api/admin/partner-ops/payments/:id/verify` | Verify or dispute Partner-collected Cash/UPI/Bank Transfer payment. |
| **Commission Settings** | `GET/PUT /api/admin/partner-ops/commissions` | Configure Global & Category-wise `LEAD_ACCEPTANCE` and `JOB_COMPLETION` rules (`FIXED`, `PERCENTAGE`, `FIXED_PLUS_PERCENTAGE`). |
| **Partner Wallet Control** | `POST /api/admin/partner-ops/partners/:id/wallet-adjust` | Recharge, Refund, Credit/Debit Adjustment with mandatory audit reason + ledger entry. |
| **System Settings & Review QR** | `GET/PUT /api/admin/partner-ops/settings` | Configure batch size (2–3), accept timer (1–3m), GPS radius, OTP expiry, warranty days (45/90), min/negative wallet rules, provider modes (`MOCK`/live), and upload OMAA Official Google Review QR. |
| **Reports, Analytics & Audit Logs** | `GET /api/admin/partner-ops/analytics`, `GET /api/admin/partner-ops/audit-logs` | Partner performance, acceptance rates, commission revenue, warranty claims, and full immutable audit trail. |
