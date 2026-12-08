# OMAA Partner App 2.0 – Codebase Audit, Architecture & Delivery Blueprint

**Prepared for:** OMAA Company (Super Admin Ecosystem)  
**Companion Deliverables:**
- MySQL Migration Schema: [`docs/partner_app_2_0_schema.sql`](./partner_app_2_0_schema.sql)
- Complete REST & Push API Specification: [`docs/PARTNER_APP_2_0_API_SPEC.md`](./PARTNER_APP_2_0_API_SPEC.md)

---

## 1. Existing Website, Rate Card & Backend Audit

### What Already Exists in `omaaecom`
1. **Unified Next.js 16 + MySQL Backend**
   - Framework: Next.js 16.3.1 (App Router, React 19, TypeScript, Tailwind CSS 4).
   - Database: MySQL via `mysql2/promise` connection pool (`lib/db.ts`).
   - Firebase SDK (`firebase`) is already in `package.json`.
2. **Central Rate Card (Reuse Directly — Zero Duplication)**
   - Website Rate Card (`app/rate-card/page.tsx`) and Admin Rate Card (`app/admin/rate-cards/page.tsx`, `app/api/admin/rate-cards/route.ts`) already read from `categories`, `rate_headings`, `rate_cards`, and `services`.
   - Partner App 2.0 will query these exact tables read-only and lock estimate prices server-side from `rate_cards.id` / `services.id`.
3. **Existing Bookings, Zones & Geocoding**
   - Website bookings enter via `POST /api/bookings` (`app/api/bookings/route.ts`) into `bookings`.
   - `service_zones` table (`database.sql`) and geocoding helpers (`app/api/location/geocode/route.ts`, `lib/reverse-geocode.ts`, `lib/google-maps.ts`) already exist.
4. **Existing Admin Panel (`/admin/**`)**
   - Already manages categories, subcategories, services, rate cards, rate headings, zones, bookings, warranties, GST settings, KYC (`kyc_records`), and worker registrations (`registration_records`).
5. **Empty Partner Placeholders**
   - `app/partner/login` and `app/partner/bookings/[id]` exist only as empty folders.

### Critical Gaps & Risks Identified During Audit (Must Fix in Phase 1)
| # | Finding | Location | Remediation for Partner 2.0 |
|---|---|---|---|
| 1 | **Admin API routes are not protected by middleware** | `middleware.ts` (`matcher: ["/admin/:path*"]`) | Add shared `requireAdmin(req)` JWT + RBAC guard on all `/api/admin/**` routes and add `requirePartner(req)` on all `/api/partner/**` routes. |
| 2 | **Inconsistent `JWT_SECRET` fallbacks** | `middleware.ts` vs `app/api/bookings/route.ts` | Centralize auth helpers in `lib/auth-guards.ts` with dedicated `PARTNER_JWT_SECRET` and `ADMIN_JWT_SECRET` env vars. |
| 3 | **`rate_cards` table missing from `database.sql` & column mismatch** | `database.sql` & `app/api/admin/rate-cards/route.ts` (`s.price` vs `s.selling_price`) | Verify live `rate_cards` & `services` columns during migration and unify price resolution (`COALESCE(selling_price, price, 0)`). |
| 4 | **`bookings.working_status` is a 3-value legacy ENUM (`'Completed','Reject','Pendi'`)** | `database.sql` | Keep `working_status` for backward compatibility with existing website pages, and add `job_status` (15-state ENUM), `booking_source`, GPS coords, and `assigned_partner_id`. |
| 5 | **No Customer Privacy Layer** | `app/api/bookings/**` | Enforce `toPartnerBookingDTO()` serializer on every Partner endpoint so `mobile` / `customer_phone` is never exposed to Partners. |
| 6 | **No atomic concurrency lock for lead acceptance or wallet deductions** | New requirement | Use MySQL `START TRANSACTION` + `SELECT ... FOR UPDATE` on `bookings` and `partners` rows during Lead Accept & Commission Deduction to prevent double-assignment and race conditions. |

---

## 2. Unified Ecosystem Architecture

```mermaid
flowchart TB
  subgraph Clients
    WEB["OMAA Website (Customer Bookings & Rate Card)"]
    ADMIN["Super Admin Panel (/admin/**)"]
    APP["OMAA Partner App 2.0 (React Native / Expo - Android & iOS)"]
  end

  subgraph Backend["Central Backend (Next.js App Router APIs in omaaecom)"]
    AUTH["Auth & RBAC + Privacy DTO Guard"]
    DISPATCH["Lead Distribution Engine & Timeout Worker"]
    WORKFLOW["Gated Job Workflow Engine (GPS -> Selfie -> OTP -> Estimate -> Work)"]
    FINANCE["Commission Engine & Wallet Ledger"]
    RATE["Central Rate Card Service (Read-Only for Partners)"]
  end

  subgraph Providers["Pluggable External Providers (MOCK + Live Adapters)"]
    FCM["Push & Bell Alerts (FCM / Mock)"]
    GEO["Geocoding & Navigation (Google Maps / Nominatim / Mock)"]
    FACE["Face Match & Liveness (AWS Rekognition / Face++ / Mock)"]
  end

  DB[("Central MySQL Database (omaa_db)")]

  WEB --> AUTH
  ADMIN --> AUTH
  APP --> AUTH
  AUTH --> DISPATCH
  AUTH --> WORKFLOW
  AUTH --> FINANCE
  AUTH --> RATE
  DISPATCH --> FCM
  DISPATCH --> GEO
  WORKFLOW --> GEO
  WORKFLOW --> FACE
  DISPATCH --> DB
  WORKFLOW --> DB
  FINANCE --> DB
  RATE --> DB
```

---

## 3. Enforced Job State Machine (Final Development Rules)

```mermaid
flowchart LR
  A["NEW (Website / Phone Admin)"] --> B["DISPATCHING (2-3 Partners, Bell + Timer)"]
  B -->|Partner Accepts + Acceptance Comm.| C["ACCEPTED"]
  B -->|Reject / Timeout| B
  C --> D["ARRIVED (GPS Check)"]
  D -->|Live Camera + GPS Radius + Face & Liveness Pass| E["SELFIE_VERIFIED"]
  E -->|Admin Generates 1-Time OTP| F["OTP_VERIFIED (Job Open)"]
  F --> G["DIAGNOSIS_DONE (+ Before Photos)"]
  G -->|Central Rate Card Only| H["ESTIMATE_SUBMITTED"]
  H -->|Admin Gets Customer Approval| I["ESTIMATE_APPROVED"]
  H -->|Rejected -> Revise| G
  I --> J["WORK_IN_PROGRESS"]
  J -->|After Photos + Notes| K["WORK_COMPLETED (Invoice + Completion Comm. + 45d/90d Warranty)"]
  K -->|Cash / UPI / Bank| L["PAYMENT_RECORDED"]
  L -->|OMAA Official Google Review QR| M["CLOSED"]
```

**Hard Server Guards:**
- No Selfie/GPS/Liveness Pass → **OTP Request & Generation Blocked**
- No Valid Admin OTP → **Job Open & Diagnosis Blocked**
- Job Not Open → **Estimate Generation Blocked**
- No Admin/Customer Estimate Approval → **Work Start Blocked**
- Partner can **never** see customer phone number or edit rate card prices.

---

## 4. Pluggable Provider Strategy (Local Test Mode → Live Keys)

Every third-party integration sits behind a TypeScript interface in `lib/partner/providers/` controlled by `partner_system_settings`:

1. **`GeocodingProvider`** (`MOCK` | `GOOGLE` | `NOMINATIM`)
   - `geocodeAddress(address)` → `{ lat, lng, formattedAddress }`
   - `MOCK` mode returns deterministic Delhi NCR coordinates for fast local testing without API billing.
2. **`FaceLivenessProvider`** (`MOCK` | `AWS_REKOGNITION` | `FACEPP`)
   - `verifyLiveSelfie(liveImageBuffer, referencePhotoUrl)` → `{ faceMatched, faceMatchScore, livenessPassed, livenessScore, raw }`
   - `MOCK` mode validates image presence + `capture_source === 'LIVE_CAMERA'` and returns configurable pass/fail scores for end-to-end testing.
3. **`PushNotificationProvider`** (`MOCK` | `FCM`)
   - `sendLeadBellNotification(tokens, payload)` → `{ messageId, status }`
   - `MOCK` mode writes notifications to `partner_notifications` + console log (and mobile app polls/subscribes to incoming leads in dev), while `FCM` sends real high-priority Android (`omaa_lead_bell` channel) and iOS time-sensitive push alerts with custom bell sound.

---

## 5. Partner Mobile App (React Native / Expo) – Urban Company Style UI Map

- **Project Location:** `partner-app/` (sibling Expo TypeScript workspace inside the repo or dedicated folder, sharing API types with `omaaecom`).
- **Bottom Navigation (5 Tabs):**
  1. **Home:** Availability toggle, 12-KPI Dashboard cards, Wallet low-balance banner, Today's schedule.
  2. **Leads:** Incoming Leads (countdown timer + Accept/Reject), Accepted Leads, Rejected Leads.
  3. **My Jobs:** Active, Pending, Completed, Cancelled, Booking History + Gated Job Execution Stepper.
  4. **Earnings:** Total Earnings, Acceptance vs Completion Commission breakdown, Wallet Balance & Ledger.
  5. **Profile:** KYC status badge, Availability Calendar, Central Rate Card viewer, Warranty History, Notifications, Company Google Review QR, Help & Support, Terms, Logout.
- **Full-Screen Incoming Lead Modal:** Triggered by Push / Bell alert (including background/wake), looping bell sound, live countdown ring (1–3 min admin-configured), Category + Area + Slot + Problem preview (no customer phone), large **Accept** & **Reject** buttons.
- **Camera-Only Selfie Screen:** Uses `expo-camera` live capture directly (gallery picker completely disabled) + `expo-location` high-accuracy GPS coordinates attached at capture time.

---

## 6. Phased Delivery Roadmap

| Phase | Scope | Key Deliverables |
|---|---|---|
| **Phase 1: Core DB & Security Foundation** | Run MySQL migration (`docs/partner_app_2_0_schema.sql`), build `lib/partner/` auth guards, Privacy DTO, Audit Logger, and Pluggable Providers (`MOCK` + live interfaces). | Idempotent DB migration runner, JWT Partner Auth, KYC & Profile APIs. |
| **Phase 2: Lead Engine, Rate Card & Wallet/Commission** | Automatic & Manual Lead Distribution, Timeout Escalation, Atomic Accept + Acceptance Commission deduction, Partner Wallet Ledger, Read-Only Central Rate Card API, Availability Calendar API. | Complete Lead & Financial backend APIs. |
| **Phase 3: Gated Job Execution Workflow** | GPS Radius + Live Selfie/Face/Liveness API, Admin Job OTP API, Diagnosis & Before/After Media Upload, Central Rate Card Estimate & Approval, Invoice + Completion Commission + 45d/90d Warranty auto-activation, Payment & Company Review QR APIs. | End-to-end job lifecycle APIs passing all workflow gate tests. |
| **Phase 4: Super Admin Panel Controls** | Build `/admin/partner-ops/**` pages in `omaaecom` for all 20 Super Admin control modules (Manual Phone Booking, GPS Pin Editor, Partner KYC, Lead Dispatch, Selfie Audit, OTP Generator, Estimate Approval, Commission & Wallet Manager, Review QR, Analytics, Audit Logs). | Complete Super Admin control center. |
| **Phase 5: Partner App 2.0 (React Native / Expo)** | Scaffold `partner-app/` (Android + iOS) with Urban Company–style UI, Bell/Push incoming lead modal, Camera-only selfie + GPS verification, Gated Job Stepper, Central Rate Card Estimate builder, Wallet, Calendar, Review QR. | Runnable Android + iOS Expo app connected to Central Backend. |
| **Phase 6: E2E Workflow, Security & Provider Cutover** | Test complete 23-step workflow (Website & Phone booking → Closed), verify privacy/security gates, plug in live FCM / Google Maps / Face+Liveness keys, production deployment. | Verified production release. |
