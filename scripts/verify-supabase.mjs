/**
 * Quick check that root .env has Supabase client keys (not service role in EXPO_PUBLIC).
 * Run: node scripts/verify-supabase.mjs
 */
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(root, '.env') });

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const publishable = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const badPublicService = process.env.EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

let ok = true;

if (!url) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL');
  ok = false;
}
if (!anon && !publishable) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_ANON_KEY (or publishable key)');
  ok = false;
}
if (badPublicService) {
  console.error(
    'Remove EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY — use SUPABASE_SERVICE_ROLE_KEY without EXPO_PUBLIC_',
  );
  ok = false;
}
if (!service) {
  console.warn('SUPABASE_SERVICE_ROLE_KEY not set (OK until admin/Edge Functions)');
}

if (ok && url) {
  const key = anon || publishable;
  const res = await fetch(`${url}/rest/v1/shops?select=id&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (res.status === 404 || res.status === 406) {
    console.warn(
      'Connected, but `shops` may be missing — run supabase/migrations/20260526000001_initial_schema.sql',
    );
  } else if (!res.ok) {
    const body = await res.text();
    console.warn(`API ${res.status}:`, body.slice(0, 200));
  } else {
    console.log('Supabase OK — anon key works against REST API.');
  }
}

process.exit(ok ? 0 : 1);
