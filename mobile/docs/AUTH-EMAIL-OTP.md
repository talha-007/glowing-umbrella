# Email confirmation with 6-digit code

Signup sends a **6-digit code** to the user's email. They enter it on the **Enter code** screen in the app (no link tap required).

## Supabase email template

In **Authentication → Email Templates → Confirm signup**, the body must include:

```text
{{ .Token }}
```

Use the HTML from `supabase/email-templates/generated/confirmation.html` (run `npm run setup:auth-email` from repo root or `mobile/` to regenerate).

## App flow

1. Sign up → `CheckEmail` screen
2. User enters code → `verifySignupOtp()` → session created
3. Onboarding or main app

## Resend

**Resend code** calls `auth.resend({ type: 'signup', email })`.

## Password reset

Reset emails can still use magic links (`{{ .ConfirmationURL }}`) and deep links — see `AUTH-DEEP-LINK.md`.
