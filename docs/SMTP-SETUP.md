# SMTP + branded auth emails (HMS)

Project: **tqiyxoqavvjqvsyxfdxa**

## Run the setup command (correct folder)

The script lives in the **repo root**, not only there — you can also run from `mobile/`:

```bash
# From repo root (recommended)
cd D:\2026\glowing-umbrella
npm run setup:auth-email

# Or from mobile/
cd mobile
npm run setup:auth-email
```

**Without a personal access token**, the command still uploads the logo and writes HTML to `supabase/email-templates/generated/`. Use the **manual dashboard steps** below for SMTP and templates.

---

## Manual setup (no access token) — recommended

You do **not** need a Supabase “account” beyond the project you already have. SMTP and templates are set in the **project dashboard**, not via an access token.

### Step 1 — SMTP (your Gmail)

Open: [Authentication → SMTP](https://supabase.com/dashboard/project/tqiyxoqavvjqvsyxfdxa/auth/smtp)

Enable custom SMTP and fill in:

| Field | Value |
|--------|--------|
| Sender email | `hmsolutions352@gmail.com` |
| Sender name | `HMS` |
| Host | `smtp.gmail.com` |
| Port number | `587` |
| Username | `hmsolutions352@gmail.com` |
| Password | Your Gmail **app password** (16 chars, no spaces) |

Click **Save**.

### Step 2 — Email template (6-digit code)

Open: [Authentication → Email Templates](https://supabase.com/dashboard/project/tqiyxoqavvjqvsyxfdxa/auth/templates)

1. Choose **Confirm signup**
2. Subject: `Your HMS verification code`
3. Open `supabase/email-templates/generated/confirmation.html` in this repo
4. Select all → copy → paste into the **Message body** (HTML mode if the editor has it)
5. **Save**

The template must include `{{ .Token }}` (the script-generated HTML already does). Users enter the code in the app — no confirmation link required.

Repeat for **Reset password** → `recovery.html` (optional, still uses a link).

### Step 3 — Redirect URLs (password reset links only)

Open: [Authentication → URL Configuration](https://supabase.com/dashboard/project/tqiyxoqavvjqvsyxfdxa/auth/url-configuration)

Optional for password-reset emails:

| Field | Value |
|--------|--------|
| Site URL | `hms://auth/callback` |
| Redirect URLs | Add: `hms://auth/callback` and `exp://**` |

Save.

### Step 4 — Test

1. Sign up in the app with a **new** email address
2. Check inbox for the **6-digit code** (and spam once)
3. Enter the code on the **Enter code** screen

---

## Optional: access token (automates steps 2–3)

Only if you want one command to push SMTP + templates:

1. Log in at [supabase.com](https://supabase.com) (same login as your project)
2. Click your **profile icon** (top right) → **Account** → **Access Tokens**  
   Direct link: https://supabase.com/dashboard/account/tokens  
   (This is your **personal** Supabase account, not inside the project menu.)
3. **Generate new token** → copy `sbp_...` into root `.env`:

```env
SUPABASE_ACCESS_TOKEN=sbp_...
```

4. From repo root: `npm run setup:auth-email`

---

## 1. Run migration (logo bucket) — already done if logo URL works

In [SQL Editor](https://supabase.com/dashboard/project/tqiyxoqavvjqvsyxfdxa/sql/new), run:

`supabase/migrations/20260526000003_brand_assets_email.sql`

## 2. Add SMTP to `.env` (repo root)

```env
# Personal / business SMTP (never commit real passwords to git)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_EMAIL=your@gmail.com
SMTP_SENDER_NAME=HMS

# Supabase Management API (Account → Access Tokens)
SUPABASE_ACCESS_TOKEN=sbp_...
```

### Gmail (personal email)

1. Turn on [2-Step Verification](https://myaccount.google.com/security)
2. Create an [App Password](https://myaccount.google.com/apppasswords) → Mail → Other (HMS)
3. Use:
   - Host: `smtp.gmail.com`
   - Port: `587`
   - User: your Gmail address
   - Pass: 16-character app password (not your normal password)

### Outlook / Hotmail

- Host: `smtp-mail.outlook.com`
- Port: `587`
- User / from: your Outlook address
- App password if Microsoft account has 2FA

### Other providers

Any SMTP server works. Common ports: **587** (STARTTLS) or **465** (SSL).

## 3. Apply logo + templates + SMTP (one command)

```bash
npm run setup:auth-email
```

This will:

1. Upload `mobile/assets/icon.png` → public `brand-assets/hms-logo.png`
2. Patch Supabase Auth with clean HTML templates (logo + blue button)
3. Set SMTP from your `.env`
4. Set redirect URLs for the mobile app

Options:

```bash
node scripts/setup-auth-email.mjs --upload-only
node scripts/setup-auth-email.mjs --templates-only
```

Without `SUPABASE_ACCESS_TOKEN`, the script still uploads the logo and writes HTML to `supabase/email-templates/generated/` for manual paste in the dashboard.

## 4. Manual dashboard setup (alternative)

[Authentication → SMTP](https://supabase.com/dashboard/project/tqiyxoqavvjqvsyxfdxa/auth/smtp)

| Field | Example |
|--------|---------|
| Sender email | `your@gmail.com` |
| Sender name | `HMS` |
| Host | `smtp.gmail.com` |
| Port | `587` |
| Username | `your@gmail.com` |
| Password | App password |

[Authentication → Email Templates](https://supabase.com/dashboard/project/tqiyxoqavvjqvsyxfdxa/auth/templates)

Copy HTML from `scripts/setup-auth-email.mjs` output or re-run the script.

**Confirm signup** link must use:

```html
{{ .ConfirmationURL }}
```

That opens the app via `hms://auth/callback` after verification.

[Authentication → URL Configuration](https://supabase.com/dashboard/project/tqiyxoqavvjqvsyxfdxa/auth/url-configuration)

- Site URL: `hms://auth/callback`
- Redirect URLs: `hms://auth/callback`, `exp://**`

## 5. Test

1. Sign up in the app with a **new** email
2. Check inbox (and spam for first send)
3. Tap **Confirm & open app**

## Logo URL

After upload:

```
https://tqiyxoqavvjqvsyxfdxa.supabase.co/storage/v1/object/public/brand-assets/hms-logo.png
```

Replace the logo by re-running `npm run setup:auth-email` after changing `mobile/assets/icon.png`.

## Tips

- Gmail personal SMTP: ~500 emails/day limit; fine for a shop app
- For production volume, use Resend/SendGrid with your domain
- Keep auth emails short (templates already minimal)
- Do not use `EXPO_PUBLIC_` for SMTP password
