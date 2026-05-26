# HMS — Handset Management System

**HMS** is a React Native (Expo) app for Pakistani mobile shop owners: IMEI tracking, sales ledger, PTA checks, invoices, **device photos**, and **shop logos**.

Repository codename: `glowing-umbrella`.

## Documentation

Full feasibility study and phased roadmap:

- [docs/MOBILE-SHOP-APP-ROADMAP.md](docs/MOBILE-SHOP-APP-ROADMAP.md)

## Repository structure

```
mobile/          # Expo React Native app (Android-first)
supabase/        # SQL migrations & config
docs/            # Product & technical specs
```

## Quick start

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run the migration in `supabase/migrations/20260526000001_initial_schema.sql` (SQL Editor or `supabase db push`).
3. Enable Auth: Email + Google.
4. Add credentials to **repo root** `.env` (see `.env.example`):
   - `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY` (mobile app)
   - `SUPABASE_SERVICE_ROLE_KEY` (admin/scripts only — **no** `EXPO_PUBLIC_` prefix)

### 2. Mobile app

`mobile/app.config.ts` loads env from the repo root `.env`.

```bash
cd mobile
npm install
npx expo start
```

If the service role was ever prefixed with `EXPO_PUBLIC_`, **rotate it** in Supabase → Settings → API.

Press `a` for Android emulator or scan QR with **Expo Go** (SDK 54 — see [mobile/docs/EXPO-GO.md](mobile/docs/EXPO-GO.md) if you hit version errors).

## Image rules

| Asset | Limit | Storage bucket |
|-------|--------|----------------|
| Device photos | **1 MB** each, multiple per device | `device-images` |
| Shop logo | **1 MB**, one per shop | `shop-logos` |

Photos are captured in-app, compressed client-side, then uploaded to Supabase Storage.

## Current status

- [x] Roadmap & schema design
- [x] Supabase migrations (schema + auth onboarding RPC)
- [x] **Auth** — login, sign up (creates shop), session persist
- [x] **Home** — stats + quick actions
- [x] **Mobiles** — list, add, detail, photos
- [x] **Sales** — history + record sale
- [x] **Floating bottom nav** — Home · Mobiles · Sales · More
- [x] **Modern UI** — design system, auth cards, hero home, empty states
- [x] **PTA workflow** — SMS 8484, web, paste & save status
- [x] **IMEI validation** — Luhn check + duplicate warning
- [x] **Edit / remove device** — update details, soft delete
- [x] **Shop settings** — edit name, phone, address, owner
- [x] **Contacts** — buyers & suppliers list
- [x] **Sale receipts** — detail view + share (WhatsApp/SMS)
- [x] **Profit view** — purchase vs sale on device & sale detail
- [ ] Bluetooth print / PDF invoices

See roadmap Phase 1–3 for next tasks.
