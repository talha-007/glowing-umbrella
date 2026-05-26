# Supabase

## Apply migrations

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run:
   - `migrations/20260526000001_initial_schema.sql`
   - `migrations/20260526000002_auth_onboarding.sql`
   - `migrations/20260526000003_brand_assets_email.sql` (logo for auth emails)
3. In **Authentication → Providers**, enable **Email**.
4. **SMTP + email templates:** see [docs/SMTP-SETUP.md](../docs/SMTP-SETUP.md) → `npm run setup:auth-email`
5. Or with CLI: `supabase link` then `supabase db push`.

## Storage buckets (created by migration)

| Bucket | Path pattern | Max size |
|--------|----------------|----------|
| `device-images` | `{shop_id}/{device_id}/{uuid}.jpg` | 1 MB |
| `shop-logos` | `{shop_id}/logo.jpg` | 1 MB |
| `brand-assets` | `hms-logo.png` (auth emails) | 2 MB |

## Test data (manual)

After creating a user via Auth, insert a shop and link profile, then a device:

```sql
-- Example: replace USER_ID with auth.users.id
insert into shops (name, phone) values ('Test Mobile Shop', '03001234567') returning id;
-- link profile, create device, use IDs in mobile/.env
```
