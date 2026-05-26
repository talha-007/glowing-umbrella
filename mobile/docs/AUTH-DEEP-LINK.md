# Email confirmation & deep links (HMS)

After signup, Supabase sends a confirmation email. The link must redirect back into the **HMS app**, not a browser tab on `localhost`.

## 1. Supabase Dashboard (required)

Project: **tqiyxoqavvjqvsyxfdxa** → **Authentication** → **URL Configuration**

**Redirect URLs** — add every line you use (Save):

```
hms://auth/callback
exp://127.0.0.1:8081/--/auth/callback
exp://localhost:8081/--/auth/callback
```

For physical device testing with Expo Go, also add the URL shown when you run the app (Metro prints it), e.g.:

```
exp://192.168.x.x:8081/--/auth/callback
```

Or use Supabase wildcard for Expo (if enabled on your plan):

```
exp://**
```

**Site URL** (optional for mobile-only): `hms://auth/callback`

Remove reliance on `http://localhost:3000` unless you have a web app.

## 2. App scheme

`app.json` includes `"scheme": "hms"` so production builds open `hms://auth/callback`.

Restart Expo after changing `app.json`:

```bash
cd mobile && npm run start:clean
```

## 3. User flow

1. Sign up in the app.
2. Open the email **on the same phone**.
3. Tap the link → Android/iOS should open **HMS** (or Expo Go during dev).
4. App completes verification and creates the shop.

If sign-in says “email not confirmed”, use **Resend link** on the login screen (new emails use the app redirect).

## 4. Dev shortcut

To skip email confirmation while testing: Authentication → Providers → Email → disable **Confirm email**.
