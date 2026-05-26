/**
 * Dev only: confirm a user's email in Supabase Auth (skip waiting for verification mail).
 * Usage: node scripts/confirm-user-email.mjs user@example.com
 */
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(root, '.env') });

const email = process.argv[2]?.trim();
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!email) {
  console.error('Usage: node scripts/confirm-user-email.mjs user@example.com');
  process.exit(1);
}
if (!url || !serviceKey) {
  console.error('Need EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
if (listError) {
  console.error('listUsers failed:', listError.message);
  process.exit(1);
}

const user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
if (!user) {
  console.error(`No user found for ${email}`);
  process.exit(1);
}

if (user.email_confirmed_at) {
  console.log(`Already confirmed: ${email}`);
  process.exit(0);
}

const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
  email_confirm: true,
});

if (updateError) {
  console.error('updateUser failed:', updateError.message);
  process.exit(1);
}

console.log(`Confirmed ${email} — sign in in the app and finish onboarding.`);
