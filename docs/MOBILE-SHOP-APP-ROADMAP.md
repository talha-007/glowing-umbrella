# HMS — Handset Management System — Feasibility & Production Roadmap

**Product:** **HMS** (Handset Management System) — React Native (Android-first) app for local mobile shop owners in Pakistan  
**Backend:** Supabase (Auth, Postgres, Storage, Edge Functions)  
**Optional:** Python FastAPI for OCR and heavy processing  
**Last updated:** May 26, 2026

---

## Table of contents

1. [Executive summary](#executive-summary)
2. [Feature feasibility matrix](#feature-feasibility-matrix)
3. [Feature-by-feature details](#feature-by-feature-details)
3b. [Photos, camera & shop logo](#11-photos-in-app-camera--shop-logo--fully-achievable)
4. [Suggested architecture](#suggested-architecture)
5. [Legal, product, and ops constraints](#legal-product-and-ops-constraints)
6. [Recommended tech stack](#recommended-tech-stack)
7. [MVP vs full vision](#mvp-vs-full-vision)
8. [Key risks and mitigations](#key-risks-and-mitigations)
9. [Phases and tasks (scratch → production)](#phases-and-tasks-scratch--production)
10. [Immediate next steps](#immediate-next-steps)
11. [References and links](#references-and-links)

---

## Executive summary

| Area | Feasible? | Notes |
|------|-----------|--------|
| IMEI inventory, buy/sell ledger, customers | **Yes** | Core app; Supabase + React Native |
| PTA / non-PTA check | **Partial** | No public third-party API; use official channels or pursue PTA partnership |
| Stolen / blocked device | **Partial** | PTA “Blocked” covers local DIRBS; global blacklist needs paid/GSMA access |
| Police reports on device | **Limited** | No public police IMEI API; document FIR manually + PTA blocked status |
| Google + email/password auth | **Yes** | Supabase Auth |
| Subscriptions (monthly/yearly) + admin | **Yes** | Stripe and/or JazzCash/Easypaisa + admin web app |
| Invoicing + printing | **Yes** | PDF + Bluetooth thermal (ESC/POS); optional FBR if tax-registered |
| Contacts, scan codes, IMEI from photo | **Yes** | RN permissions + scanner + OCR (on-device and/or Python API) |
| Multiple phone photos per device | **Yes** | In-app camera + gallery; Supabase Storage |
| Shop logo upload | **Yes** | Single logo per shop; used on invoices |

Most of the product is buildable with standard mobile + backend patterns. The main risks are **PTA integration**, **stolen-device data sources**, and **Pakistan payments/compliance**—not React Native itself.

---

## Feature feasibility matrix

| Feature | Status | Implementation notes |
|---------|--------|----------------------|
| Manage mobiles & IMEIs | Fully achievable | Postgres + RLS per shop; dual IMEI support |
| Mobile sales tracking | Fully achievable | Purchases, sales, parties (buyer/supplier) |
| PTA / non-PTA check | Partial | SMS 8484, DVS web, PTA app; no public merchant API |
| Stolen device check | Partial | PTA Blocked + optional GSMA/paid APIs |
| Police reports | Limited | Manual FIR fields; no public police API |
| Google / email auth | Fully achievable | Supabase Auth |
| Admin + subscriptions | Fully achievable | Web admin + payment webhooks |
| Invoicing | Fully achievable | PDF generation; optional FBR module |
| Printing | Fully achievable | Bluetooth ESC/POS + system print |
| Contacts access | Fully achievable | `react-native-contacts` + permissions |
| Barcode / QR scan | Fully achievable | Vision Camera / ML Kit |
| IMEI from images | Achievable | On-device OCR + Python API fallback |
| Python APIs | Achievable | FastAPI on separate host; JWT from Supabase |
| Device photos (multiple) | Fully achievable | `device_images` table + Storage bucket |
| In-app camera capture | Fully achievable | `expo-camera` / `expo-image-picker` |
| Shop logo upload | Fully achievable | `shops.logo_path` + `shop-logos` bucket |
| 1 MB photo size limit | Fully achievable | Client compress + server/policy enforce |

---

## Feature-by-feature details

### 1. Mobile inventory, sales, IMEI tracking — Fully achievable

- Store devices with 1–2 IMEIs (dual SIM), brand/model, condition, purchase/sale price, status (in stock / sold / returned).
- Link each unit to **supplier** (bought from) and **buyer** (sold to) with CNIC/phone optional.
- Supabase tables + Row Level Security (RLS) per shop (`shop_id` on every row).
- Offline-first optional later (SQLite sync); v1 can be online-only.

**Core tables (conceptual):**

- `shops`, `profiles`, `devices`, `device_imeis`
- `parties` (buyers/suppliers)
- `purchases`, `sales`, `sale_line_items`
- `pta_checks`, `invoices`, `invoice_items`
- `device_images` (multiple photos per device)

---

### 11. Photos, in-app camera & shop logo — Fully achievable

Shop owners need visual records of each handset (front, back, box, IMEI sticker) and branding on invoices.

#### Requirements

| Requirement | Rule |
|-------------|------|
| Photos per device | **Multiple** (no hard cap in v1; suggest soft limit 10 per device in UI) |
| Capture method | **In-app camera** (primary) + optional pick from gallery |
| Max file size | **1 MB** per image after compression |
| Formats | JPEG/WebP (PNG converted on upload) |
| Shop logo | **One logo per shop**; replace on re-upload |
| Logo max size | **1 MB** (same limit) |
| Storage | Supabase Storage with RLS scoped to `shop_id` |

#### Client flow (device photos)

1. User opens device → **Photos** section.
2. Tap **Take photo** → in-app camera (`expo-camera`).
3. On capture: resize/compress to ≤ 1 MB (e.g. `expo-image-manipulator`: max width 1280, quality ~0.7–0.8).
4. If still > 1 MB, reject with message: *"Photo must be under 1 MB. Try again."*
5. Upload to bucket `device-images` at path `{shop_id}/{device_id}/{uuid}.jpg`.
6. Insert row in `device_images` (`storage_path`, `size_bytes`, `sort_order`, `caption` optional).
7. Thumbnail grid on device detail; tap to view full screen; swipe delete.

#### Client flow (shop logo)

1. Onboarding or **Shop settings** → **Upload logo**.
2. Camera or gallery → compress to ≤ 1 MB.
3. Upload to `shop-logos/{shop_id}/logo.jpg` (overwrite previous).
4. Update `shops.logo_path` and show on invoices/PDF.

#### Server / Storage policies

- Buckets: `device-images` (private), `shop-logos` (private; signed URLs for display).
- RLS: authenticated user’s `shop_id` must match path prefix.
- Optional Edge Function: reject upload if `Content-Length` > 1_048_576 bytes (belt-and-suspenders).
- MIME allowlist: `image/jpeg`, `image/webp`.

#### Libraries (React Native / Expo)

- `expo-camera` — in-app capture
- `expo-image-picker` — gallery fallback
- `expo-image-manipulator` — resize/compress before upload
- `@supabase/supabase-js` — `storage.from(bucket).upload()`

#### Invoice / PDF

- Embed shop logo from signed URL on invoice header.
- Optional: first device photo on sale receipt (v2).

---

### 2. PTA / non-PTA verification — Partially achievable (important)

#### What PTA officially offers today

- SMS IMEI to **8484**
- Web: https://dvs.pta.gov.pk/
- Official **PTA DVS** app (scan IMEI)
- DIRBS portal for registration: https://dirbs.pta.gov.pk/

#### What is not clearly published

- A documented **REST API for third-party shop apps** (unlike FBR digital invoicing, which has a formal API).

#### Practical options for the app

| Approach | Feasibility | Risk |
|----------|-------------|------|
| Deep link / WebView to `dvs.pta.gov.pk` + save result manually | High | Low |
| “Check via SMS” helper (copy IMEI, open SMS to 8484) | High | Low |
| Backend that scrapes DVS web form | Technically possible | **High** — ToS, breakage, legal |
| **Formal PTA / DIRBS B2B API** (partnership) | Best for production | Requires outreach to PTA |

**Recommendation:** Ship v1 with **official UX** (open DVS, SMS template, paste PTA reply into app). In parallel, **email PTA** for merchant/API access. PTA replies include: Compliant, Non-compliant, Blocked, duplicate IMEI, etc.

“Blocked” in PTA messaging is often tied to **stolen/lost or non-compliant** devices in DIRBS—not a separate “police report” API.

---

### 3. Stolen phone / police reports — Partially achievable

| Source | What you get | Access |
|--------|----------------|--------|
| **PTA DIRBS** | Blocked / non-compliant (Pakistan networks) | SMS, DVS, app |
| **GSMA Device Check / Block List** | Global lost/stolen flags | Commercial; qualified users |
| **Resellers (Phonecheck, CellDe, etc.)** | Blacklist + model info | Paid per IMEI |
| **Pakistan police national API** | FIR by IMEI | **Not publicly available** for random apps |

#### Realistic product design

- **Auto:** store PTA check result + timestamp.
- **Optional paid tier:** GSMA/reseller API per check (pass cost to subscriber).
- **Manual:** “Police FIR #”, station, notes, photo of FIR—shop liability stays with the shop; app is a record system.

Do not promise “full police database search” unless you have a **written data-sharing agreement** with authorities.

---

### 4. Auth (Google, email/password) — Fully achievable

- Supabase Auth: email/password, Google OAuth (Android client ID in Google Cloud + Supabase redirect URLs).
- Multi-tenant: one `shops` row per owner; staff roles later (`owner`, `cashier`).

---

### 5. Subscriptions + admin — Fully achievable

- **Plans:** `monthly`, `yearly` in Stripe Products or local gateway plans.
- **Enforcement:** Edge Function checks `subscriptions.status` before PTA bulk checks / staff seats / IMEI OCR quota.
- **Admin panel (web):** Next.js or React admin on Supabase `service_role` (server only): list shops, extend trial, disable account, view MRR, support tickets.

#### Payments in Pakistan

- **Stripe:** works for cards; many shop owners prefer **JazzCash / Easypaisa**.
- Use **JazzCash merchant API** (recurring where supported) or aggregators (unified checkout + webhooks).
- Webhooks → Supabase `subscriptions` table (same pattern as Stripe Sync / custom handlers).

---

### 6. Invoicing + printing — Fully achievable

- **Invoice data:** line items, IMEI(s), buyer, tax, shop logo → PDF (server or `react-native-html-to-pdf`).
- **Print:**
  - Bluetooth **ESC/POS** thermal (58mm/80mm): e.g. `@phattran1201/react-native-bluetooth-printer`, `@finan-me/react-native-thermal-printer`.
  - Android system print for PDF.
- **FBR digital invoicing:** separate legal requirement if the shop is **sales-tax registered** (PRAL API, bearer token, sandbox scenarios). Optional module, not required for every small shop.

---

### 7. Contacts — Fully achievable

- `react-native-contacts` + `READ_CONTACTS` (Android 13+ granular permissions).
- Map contact → buyer/supplier record (name, phone); do not upload full address book without consent and privacy policy.

---

### 8. Scan barcodes / QR — Fully achievable

- `react-native-vision-camera` + code scanner, or ML Kit barcode API.
- IMEI is usually **typed or OCR**, not a standard retail barcode (sometimes on box label—still OCR/parse).

---

### 9. Extract IMEI from images — Achievable (hybrid recommended)

| Layer | Technology |
|-------|------------|
| On-device | ML Kit Text Recognition / document scanner OCR; regex `^\d{15}$` + Luhn check |
| Cloud (Python) | FastAPI + OpenCV preprocess + Tesseract/EasyOCR/PaddleOCR; return IMEI list + confidence |
| UX | Camera capture of label/settings screenshot; user confirms before save |

Python API fits **batch/low-confidence** images; keep PII minimal and use authenticated calls from Supabase JWT.

---

### 10. Python APIs — Achievable

Deploy separately from Supabase:

- **FastAPI** on Railway / Render / Fly.io / AWS
- Endpoints: `/ocr/imei`, `/validate/imei`, `/pta/check` (only if licensed)
- Auth: verify Supabase JWT; rate limit by subscription tier

Supabase Edge Functions (Deno) can orchestrate calls; heavy OCR stays on Python.

---

## Suggested architecture

```mermaid
flowchart TB
  subgraph client [React Native Android]
    RN[Inventory Sales Invoice Scan OCR UI]
  end

  subgraph supabase [Supabase]
    Auth[Auth Google Email]
    DB[(Postgres RLS)]
    Storage[Storage receipts photos]
    Edge[Edge Functions webhooks]
  end

  subgraph services [Backend services]
    Py[Python FastAPI OCR optional PTA proxy]
    Admin[Admin Web Next.js]
  end

  subgraph external [External]
    PTA[PTA DVS SMS - official]
    Pay[JazzCash Stripe]
    BL[GSMA or IMEI vendor API optional]
  end

  RN --> Auth
  RN --> DB
  RN --> Storage
  RN --> Py
  Admin --> DB
  Edge --> Pay
  Edge --> DB
  Py --> PTA
  Py --> BL
  RN --> PTA
```

### Data flow (high level)

1. Shop owner signs in via Supabase Auth.
2. App reads/writes shop data under RLS (`shop_id`).
3. PTA check: user uses official channel → pastes or future API → stored in `pta_checks`.
4. OCR: on-device first → optional Python API → user confirms IMEI.
5. Invoice: generated in app or Edge Function → PDF/thermal print.
6. Subscription: payment gateway webhook → Edge Function → `subscriptions` → feature gates.

---

## Legal, product, and ops constraints

Plan these early—not only at launch.

1. **PTA:** Prefer official flows; pursue API partnership before automating DVS scraping.
2. **Privacy:** CNIC, IMEI, customer phones—clear privacy policy; minimize data collection.
3. **Play Store:** Justify contacts, camera, Bluetooth; complete Data safety form.
4. **Liability:** Display disclaimer: PTA/stolen checks are indicative; shop must verify physically.
5. **Subscriptions:** Business registration, refund policy, support channel (WhatsApp common in PK).
6. **FBR:** Only if targeting sales-tax-registered retailers; separate compliance track.

---

## Recommended tech stack

| Layer | Choice |
|-------|--------|
| Mobile | React Native + TypeScript (Expo for speed, or bare RN) |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions) |
| Images | Supabase Storage (`device-images`, `shop-logos`); 1 MB limit |
| Camera | Expo Camera + Image Manipulator |
| OCR service | Python FastAPI (deployed separately) |
| Admin | Next.js + Supabase admin client (server-side only) |
| Payments | JazzCash/Easypaisa + optional Stripe |
| Printing | ESC/POS Bluetooth + PDF |
| IMEI checks | PTA manual/official + optional GSMA/vendor API |
| Monitoring | Sentry (app + API) |
| Email (optional) | Resend for admin/notifications |

---

## MVP vs full vision

### MVP (≈8–10 weeks, 1 developer)

- Auth (Google + email)
- Shop setup + **logo upload (≤ 1 MB)**
- Devices + dual IMEI + **multiple photos (in-app camera, ≤ 1 MB each)**
- Buy/sell parties
- Manual PTA result logging
- Invoice PDF
- Basic subscription gate
- Android release (internal/closed testing)

### Full vision (+8–12 weeks)

- Auto PTA (if API approved)
- Cloud OCR + on-device OCR
- Thermal Bluetooth print
- Blacklist API integration
- Admin portal
- JazzCash/Easypaisa billing
- Staff accounts / multi-user
- FBR digital invoicing module (optional)
- iOS build

---

## Key risks and mitigations

| Risk | Mitigation |
|------|------------|
| No PTA public API | Deep link + manual log; pursue PTA partnership |
| Police data unavailable | PTA blocked status + optional GSMA; manual FIR fields |
| OCR misreads IMEI | Always human-confirm; Luhn validation |
| Subscription churn | Local payments (JazzCash); Urdu support; fair pricing |
| Play Store rejection | Clear permission rationale; privacy policy URL |
| Scraping DVS breaks | Do not rely on scrape in production |
| Per-check API costs | Pass through on higher tier or limit free checks |
| Large uncompressed photos | Client-side compress; block upload > 1 MB; Storage policy |
| Storage costs at scale | JPEG/WebP only; optional cleanup on device delete |

---

## Phases and tasks (scratch → production)

### Phase 0 — Discovery & foundation (Weeks 1–2)

| # | Task | Deliverable |
|---|------|-------------|
| 0.1 | Define MVP scope | Written scope doc: inventory, sales, IMEI, manual PTA, invoice PDF, one plan |
| 0.2 | Interview 3–5 shop owners | Notes: printers, payment preference, dual-SIM workflow |
| 0.3 | Register Supabase project | Project URL, Auth providers enabled |
| 0.4 | Enable Auth: Google + email | OAuth client IDs, redirect URLs |
| 0.5 | Contact PTA for DIRBS/DVS merchant API | Email sent; track response |
| 0.6 | Choose payment provider(s) | Decision: Stripe / JazzCash / Easypaisa / both |
| 0.7 | Business & legal basics | App name, package ID, privacy policy draft |
| 0.8 | Create repo structure | `mobile/`, `admin/`, `api/` (Python), `supabase/` |

---

### Phase 1 — Project setup (Weeks 2–3)

| # | Task | Deliverable |
|---|------|-------------|
| 1.1 | Init React Native app (Android-first) | Runnable app on device/emulator |
| 1.2 | Design system & navigation | Screens shell, PKR formatting, EN/UR strings plan |
| 1.3 | Supabase schema v1 | Migration files for core tables |
| 1.4 | RLS policies v1 | Users isolated by `shop_id` |
| 1.5 | Seed script + ERD | Diagram + test shop data |
| 1.6 | CI basics | Lint, typecheck on PR |

**Schema tables (v1):**

- `shops`
- `profiles` (links `auth.users` → `shops`)
- `devices`
- `device_imeis`
- `parties`
- `purchases`
- `sales`
- `sale_line_items`
- `pta_checks`
- `invoices`
- `invoice_items`
- `subscriptions` (stub until Phase 9)
- `device_images` (multiple photos per device)

**Storage buckets (v1):**

- `device-images` — `{shop_id}/{device_id}/{file_id}.jpg`
- `shop-logos` — `{shop_id}/logo.jpg`

**Constants:** `MAX_IMAGE_BYTES = 1_048_576` (1 MB)

---

### Phase 2 — Auth & onboarding (Weeks 3–4)

| # | Task | Deliverable |
|---|------|-------------|
| 2.1 | Sign up / sign in UI | Email + password flows |
| 2.2 | Google Sign-In | Working on Android |
| 2.3 | Password reset | Email link flow |
| 2.4 | Onboarding: create shop | Name, address, phone |
| 2.5 | Shop logo upload | Camera/gallery, compress ≤ 1 MB, `shop-logos` bucket |
| 2.6 | Profile screen | Edit shop, change logo, sign out |
| 2.7 | Subscription gate stub | Free trial banner; block if expired (mock) |

---

### Phase 3 — Core inventory (Weeks 4–6)

| # | Task | Deliverable |
|---|------|-------------|
| 3.1 | Add device form | Brand, model, color, condition, purchase price |
| 3.2 | IMEI entry | Manual input, dual IMEI, 15-digit validation |
| 3.3 | Luhn / format validation | Reject invalid IMEI |
| 3.4 | Duplicate IMEI warning | Within shop DB |
| 3.5 | Link supplier party on purchase | Optional at add time |
| 3.6 | Device list screen | Filters: in stock / sold |
| 3.7 | Search by IMEI | Quick find |
| 3.8 | Device detail screen | Full history placeholder |
| 3.9 | Edit / delete device | Soft delete recommended |
| 3.10 | Audit log | `device_events` table + UI timeline |
| 3.11 | In-app camera component | Reusable `DeviceCamera` screen |
| 3.12 | Image compress utility | `compressImageForUpload()` → max 1 MB |
| 3.13 | Upload device photos | Multi-upload queue, progress indicator |
| 3.14 | Device photo gallery | Grid, full-screen viewer, delete |
| 3.15 | Storage RLS + policies | `device-images` bucket migrations |

---

### Phase 4 — Sales & purchase ledger (Weeks 6–8)

| # | Task | Deliverable |
|---|------|-------------|
| 4.1 | Parties CRUD | Buyers and suppliers |
| 4.2 | Record purchase | Link device ← supplier, date, amount |
| 4.3 | Record sale | Link device → buyer, sale price, payment method |
| 4.4 | Mark device sold | Status update + sale record |
| 4.5 | Sale history per device | Timeline on detail screen |
| 4.6 | Contacts integration | Pick contact → create/link party |
| 4.7 | Profit view (optional) | Sale price − purchase price per device |
| 4.8 | Returns / undo sale (optional) | Status rollback rules |

---

### Phase 5 — PTA workflow (Weeks 8–9)

| # | Task | Deliverable |
|---|------|-------------|
| 5.1 | PTA check screen | Select IMEI from device |
| 5.2 | Open DVS in browser / WebView | Button to https://dvs.pta.gov.pk/ |
| 5.3 | SMS 8484 helper | Copy IMEI + open SMS intent |
| 5.4 | Manual paste PTA reply | Parse to enum: Compliant / Non-compliant / Blocked / Unknown |
| 5.5 | Store `pta_checks` history | Per IMEI, timestamp, raw message |
| 5.6 | Device card badges | Visual status on list/detail |
| 5.7 | Disclaimer text | Not legal advice; verify physically |
| 5.8 | (Future) PTA API integration | Edge Function when/if partnership approved |

**PTA status enum (suggested):**

- `compliant`
- `non_compliant`
- `blocked`
- `duplicate`
- `unknown`

---

### Phase 6 — Scanning & OCR (Weeks 9–11)

| # | Task | Deliverable |
|---|------|-------------|
| 6.1 | Camera permission flow | Android 13+ compliant |
| 6.2 | Barcode / QR scanner | Box SKU optional metadata |
| 6.3 | On-device OCR for IMEI | ML Kit or document scanner plugin |
| 6.4 | IMEI regex + Luhn from OCR text | Extract candidates |
| 6.5 | Confirm dialog before save | User picks correct IMEI |
| 6.6 | Deploy Python FastAPI | `/ocr/imei` endpoint |
| 6.7 | JWT auth on Python API | Verify Supabase token |
| 6.8 | Rate limits by plan | Free vs paid OCR quota |
| 6.9 | Fallback: low confidence → cloud OCR | App calls Python when needed |
| 6.10 | OCR from device photos | Run OCR on existing `device_images` (IMEI label shots) |

---

### Phase 7 — Invoicing & printing (Weeks 11–13)

| # | Task | Deliverable |
|---|------|-------------|
| 7.1 | Invoice data model | Link to sale, line items, IMEIs |
| 7.2 | Invoice template | Shop header, **shop logo** (signed URL), totals, Urdu/English |
| 7.3 | Invoice numbering | Per-shop series |
| 7.4 | Generate PDF | In-app or server-generated URL |
| 7.5 | Share invoice | WhatsApp, email, save to files |
| 7.6 | Bluetooth printer pairing | ESC/POS 58mm/80mm |
| 7.7 | Print receipt layout | Columns, cut paper |
| 7.8 | Reprint last invoice | History list |
| 7.9 | (Optional) FBR module spec | Separate doc if targeting registered retailers |

---

### Phase 8 — Stolen / risk checks (Weeks 13–14)

| # | Task | Deliverable |
|---|------|-------------|
| 8.1 | Map PTA `blocked` to high-risk UI | Warnings before sale |
| 8.2 | Evaluate paid blacklist API | Cost per check, vendor contract |
| 8.3 | Integrate one vendor API (optional) | Edge Function proxy, store result |
| 8.4 | Manual FIR fields | Number, station, date, notes |
| 8.5 | FIR attachment upload | Supabase Storage |
| 8.6 | Risk summary on device | PTA + blacklist + FIR flags |
| 8.7 | (Optional) Risk report PDF | For customer handoff |

---

### Phase 9 — Subscriptions & admin (Weeks 14–17)

| # | Task | Deliverable |
|---|------|-------------|
| 9.1 | Define plans | Monthly / yearly prices in PKR |
| 9.2 | Stripe and/or JazzCash setup | Products, webhooks, sandbox tested |
| 9.3 | Checkout flow | Hosted payment → return to app |
| 9.4 | Webhook Edge Function | Idempotent upsert `subscriptions` |
| 9.5 | Feature flags | max devices, OCR quota, staff seats |
| 9.6 | Paywall in app | Upgrade screen when expired |
| 9.7 | Admin web app scaffold | Next.js, admin-only role |
| 9.8 | Admin: shops list | Search, filter, status |
| 9.9 | Admin: override subscription | Extend trial, comp months |
| 9.10 | Admin: usage stats | Devices count, checks count |
| 9.11 | Renewal reminders | Email or manual WhatsApp playbook |

**Subscription states (suggested):**

- `trialing`
- `active`
- `past_due`
- `canceled`
- `expired`

---

### Phase 10 — Security, QA, compliance (Weeks 17–19)

| # | Task | Deliverable |
|---|------|-------------|
| 10.1 | RLS audit | Test cross-shop access denied |
| 10.2 | No secrets in mobile app | Only anon key; service role server-only |
| 10.3 | Input validation | IMEI, prices, dates on API |
| 10.4 | Rate limiting | Auth endpoints, OCR, webhooks |
| 10.5 | Error handling & offline UX | Clear Urdu/English messages |
| 10.6 | Beta with 5–10 shops | Feedback doc |
| 10.7 | Fix printer + PTA UX friction | Prioritized bug list |
| 10.8 | Privacy policy published | URL in app and Play Console |
| 10.9 | Sentry / logging | Crash and API error tracking |

---

### Phase 11 — Production launch (Weeks 19–22)

| # | Task | Deliverable |
|---|------|-------------|
| 11.1 | Production Supabase | Backups, point-in-time if available |
| 11.2 | Production payment keys | Live webhooks configured |
| 11.3 | App signing & release build | AAB for Play Store |
| 11.4 | Play Console setup | Store listing, screenshots, Urdu copy |
| 11.5 | Internal → closed → open testing | Staged rollout |
| 11.6 | Data safety & permissions | Forms completed |
| 11.7 | Landing page | Marketing site with pricing |
| 11.8 | Demo video (Urdu) | Onboarding for shop owners |
| 11.9 | Support channel | WhatsApp / phone in app |
| 11.10 | Launch monitoring | First-week incident playbook |

---

### Phase 12 — Post-MVP enhancements (Backlog)

| # | Task | Priority |
|---|------|----------|
| 12.1 | Multi-branch shops | Medium |
| 12.2 | Staff roles & permissions | High |
| 12.3 | Offline sync (SQLite) | Medium |
| 12.4 | FBR digital invoicing | Low (segment-specific) |
| 12.5 | WhatsApp invoice automation | Medium |
| 12.6 | Analytics dashboard | Medium |
| 12.7 | iOS app | Medium |
| 12.8 | Inventory low-stock alerts | Low |
| 12.9 | Supplier payment tracking | Low |
| 12.10 | Export to Excel | Low |

---

## Task checklist (copy for project board)

Use these labels: `P0` = MVP blocker, `P1` = MVP nice-to-have, `P2` = post-MVP.

### P0 — Must ship in MVP

- [ ] Phase 0.1–0.8 Discovery complete
- [ ] Phase 1.1–1.6 Project + schema + RLS
- [ ] Phase 2.1–2.5 Auth + onboarding
- [ ] Phase 3.1–3.15 Core inventory + device photos + camera
- [ ] Phase 2.5 Shop logo upload
- [ ] Phase 4.1–4.6 Sales + parties + contacts
- [ ] Phase 5.1–5.7 PTA manual workflow
- [ ] Phase 7.1–7.5 Invoicing PDF
- [ ] Phase 9.1–9.6 Basic subscriptions
- [ ] Phase 10.1–10.5 Security + QA minimum
- [ ] Phase 11.1–11.9 Production launch

### P1 — Strong MVP

- [ ] Phase 6.1–6.5 On-device OCR
- [ ] Phase 7.6–7.8 Thermal printing
- [ ] Phase 9.7–9.10 Admin portal basics

### P2 — Post-MVP

- [ ] Phase 5.8 PTA API (if approved)
- [ ] Phase 6.6–6.9 Python OCR API
- [ ] Phase 8.2–8.7 Blacklist + FIR attachments
- [ ] Phase 12.x Backlog items

---

## Immediate next steps

1. **Confirm MVP decisions**
   - Android-only first?
   - JazzCash/Easypaisa only vs Stripe vs both?
   - Target shops: FBR-registered or not?

2. **Scaffold repository**
   - `mobile/` React Native app
   - `supabase/migrations/` schema
   - `admin/` Next.js (later)
   - `api/` Python FastAPI (later)

3. **Draft PTA outreach email** for DIRBS merchant/API access.

4. **Start Phase 0 + Phase 1** in parallel once decisions are locked.

---

## References and links

### Pakistan — PTA / DIRBS

- DIRBS FAQs: https://dirbs.pta.gov.pk/faqs
- Device Verification (DVS): https://dvs.pta.gov.pk/
- DIRBS registration: https://dirbs.pta.gov.pk/drs
- PTA check via SMS: send 15-digit IMEI to **8484**
- PTA DVS app: Play Store / App Store (Pakistan Telecommunication Authority)

### Stolen / blacklist (commercial)

- GSMA Device Check: https://devicecheck.gsma.com/
- Example reseller APIs: Phonecheck, CellDe (paid per IMEI; evaluate contracts)

### Payments — Pakistan

- JazzCash sandbox: https://sandbox.jazzcash.com.pk/SandboxDocumentation/
- JazzCash corporate onboarding: https://corporateonboarding.jazzcash.com.pk/online-payment

### Payments — international

- Supabase + Stripe: https://supabase.com/docs
- Stripe Sync Engine: https://supabase.com/blog/stripe-sync-engine-integration

### FBR (optional, tax-registered shops)

- FBR Digital Invoicing API (PRAL): production `https://gw.fbr.gov.pk/di_data/v1/di/postinvoicedata`
- Sandbox endpoint for 28 mandatory test scenarios

### React Native libraries (examples)

- Bluetooth ESC/POS: `@phattran1201/react-native-bluetooth-printer`
- Thermal printer: `@finan-me/react-native-thermal-printer`
- Contacts: `react-native-contacts`
- Document scan + OCR: `@preeternal/react-native-document-scanner-plugin`
- Barcode: `react-native-vision-camera` + code scanner

### Backend

- Supabase: https://supabase.com/docs
- FastAPI: https://fastapi.tiangolo.com/

---

## Appendix A — `device_images` record

```json
{
  "id": "uuid",
  "shop_id": "uuid",
  "device_id": "uuid",
  "storage_path": "shop_uuid/device_uuid/photo_uuid.jpg",
  "size_bytes": 524288,
  "mime_type": "image/jpeg",
  "sort_order": 0,
  "caption": "Back panel IMEI sticker",
  "created_at": "2026-05-26T10:00:00Z",
  "created_by": "user_id"
}
```

**Rules:** `size_bytes` must be ≤ `1048576`. On device delete, cascade delete storage objects.

---

## Appendix B — Shop logo storage

| Field | Value |
|-------|--------|
| Bucket | `shop-logos` |
| Path | `{shop_id}/logo.jpg` |
| DB column | `shops.logo_path` |
| Max size | 1 MB |
| Recommended dimensions | 512×512 px (display); compress before upload |

---

## Appendix C — Suggested `pta_checks` record

```json
{
  "id": "uuid",
  "shop_id": "uuid",
  "device_id": "uuid",
  "imei": "352099001761481",
  "status": "compliant",
  "source": "manual_sms",
  "raw_message": "IMEI is compliant...",
  "checked_at": "2026-05-26T10:00:00Z",
  "checked_by": "user_id"
}
```

**Source values:** `manual_sms`, `manual_web`, `manual_app`, `api_pta`, `api_gsma`

---

## Appendix D — Suggested device status flow

```
purchased → in_stock → sold
                ↓
            returned (optional → in_stock)
```

---

## Appendix E — IMEI validation rules

- Exactly **15 digits** (GSMA IMEI format for most phones).
- **Luhn check** on first 14 digits (15th is check digit).
- Dual SIM: store **two rows** in `device_imeis` or two nullable columns with slot `1` / `2`.
- Warn on duplicate within shop; warn on duplicate across sales history.

---

## Appendix F — PTA outreach email template (draft)

**Subject:** Request for DIRBS / DVS API access — B2B mobile retailer application

**Body:**

We are building a mobile application for licensed mobile phone retailers in Pakistan to manage inventory, sales records, and IMEI verification at point of sale. Our goal is to help shops verify device compliance before purchase and sale, in line with DIRBS objectives.

We currently direct users to official PTA channels (SMS 8484, DVS web, PTA DVS app) and log results manually. We would like to inquire whether PTA offers a **merchant or B2B API** for IMEI status queries suitable for integrated POS/retailer tools.

Please advise on:
- Available APIs or approved integration partners
- Registration and compliance requirements
- Rate limits and acceptable use
- Test/sandbox environment

Company / app name: [TBD]  
Contact: [TBD]  
Website: [TBD]

Thank you.

---

*Document generated for the glowing-umbrella project. Update this file as scope and PTA/payment decisions change.*
