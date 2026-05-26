/**
 * Upload HMS logo + apply SMTP + email templates to Supabase Auth.
 *
 * Required in root .env:
 *   EXPO_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   SUPABASE_ACCESS_TOKEN  (https://supabase.com/dashboard/account/tokens)
 *
 * SMTP (your personal / business mail):
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS
 *   SMTP_FROM_EMAIL, SMTP_SENDER_NAME
 *
 * Usage:
 *   node scripts/setup-auth-email.mjs
 *   node scripts/setup-auth-email.mjs --upload-only
 *   node scripts/setup-auth-email.mjs --templates-only
 */
import { config } from 'dotenv';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
config({ path: resolve(root, '.env') });

const args = new Set(process.argv.slice(2));
const uploadOnly = args.has('--upload-only');
const templatesOnly = args.has('--templates-only');

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const accessToken = process.env.SUPABASE_ACCESS_TOKEN;
const projectRef = url?.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];

const smtp = {
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  user: process.env.SMTP_USER || process.env.SMTP_FROM_EMAIL,
  pass: process.env.SMTP_PASS,
  from: process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER,
  senderName: process.env.SMTP_SENDER_NAME || 'HMS',
};

const redirectAllowList = [
  'hms://auth/callback',
  'exp://127.0.0.1:8081/--/auth/callback',
  'exp://localhost:8081/--/auth/callback',
  'exp://**',
].join(',');

function logoPublicUrl() {
  return `${url}/storage/v1/object/public/brand-assets/hms-logo.png`;
}

function buildTemplate({ title, body, actionLabel, actionUrl, footer }) {
  const layoutPath = resolve(root, 'supabase/email-templates/layout.html');
  return readFileSync(layoutPath, 'utf8')
    .replaceAll('__LOGO_URL__', logoPublicUrl())
    .replace('__TITLE__', title)
    .replace('__BODY__', body)
    .replace('__ACTION_LABEL__', actionLabel)
    .replace('__ACTION_URL__', actionUrl)
    .replace('__FOOTER__', footer);
}

function buildOtpTemplate({ title, body, footer }) {
  const layoutPath = resolve(root, 'supabase/email-templates/layout-otp.html');
  return readFileSync(layoutPath, 'utf8')
    .replaceAll('__LOGO_URL__', logoPublicUrl())
    .replace('__TITLE__', title)
    .replace('__BODY__', body)
    .replace('__TOKEN__', '{{ .Token }}')
    .replace('__FOOTER__', footer);
}

function templatesPayload() {
  const confirmUrl = '{{ .ConfirmationURL }}';
  const recoveryUrl = '{{ .ConfirmationURL }}';
  const magicUrl = '{{ .ConfirmationURL }}';

  return {
    mailer_subjects_confirmation: 'Your HMS verification code',
    mailer_subjects_recovery: 'Reset your HMS password',
    mailer_subjects_magic_link: 'Sign in to HMS',
    mailer_subjects_invite: 'You are invited to HMS',

    mailer_templates_confirmation_content: buildOtpTemplate({
      title: 'Your verification code',
      body: 'Enter this code in the HMS app to confirm <strong>{{ .Email }}</strong>.',
      footer: 'Code expires in 1 hour. If you did not sign up, ignore this email.',
    }),

    mailer_templates_recovery_content: buildTemplate({
      title: 'Reset password',
      body: 'We received a password reset request for <strong>{{ .Email }}</strong>.',
      actionLabel: 'Reset password',
      actionUrl: recoveryUrl,
      footer: 'If you did not request this, ignore this email.',
    }),

    mailer_templates_magic_link_content: buildTemplate({
      title: 'Sign in',
      body: 'Use the button below to sign in to HMS on your device.',
      actionLabel: 'Sign in',
      actionUrl: magicUrl,
      footer: 'Link expires in 1 hour.',
    }),

    mailer_templates_invite_content: buildTemplate({
      title: 'You are invited',
      body: 'You have been invited to join HMS.',
      actionLabel: 'Accept invite',
      actionUrl: confirmUrl,
      footer: '',
    }),
  };
}

function writeTemplateFiles() {
  const outDir = resolve(root, 'supabase/email-templates/generated');
  mkdirSync(outDir, { recursive: true });

  const files = {
    confirmation: templatesPayload().mailer_templates_confirmation_content,
    recovery: templatesPayload().mailer_templates_recovery_content,
    magic_link: templatesPayload().mailer_templates_magic_link_content,
    invite: templatesPayload().mailer_templates_invite_content,
  };

  for (const [name, html] of Object.entries(files)) {
    writeFileSync(resolve(outDir, `${name}.html`), html, 'utf8');
  }

  console.log('Templates written to supabase/email-templates/generated/');
}

async function uploadLogo() {
  if (!url || !serviceKey) {
    console.error('Need EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const logoPath = resolve(root, 'mobile/assets/icon.png');
  const bytes = readFileSync(logoPath);

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await admin.storage.from('brand-assets').upload('hms-logo.png', bytes, {
    upsert: true,
    contentType: 'image/png',
    cacheControl: '3600',
  });

  if (error) {
    console.error('Logo upload failed:', error.message);
    console.error('Run migration 20260526000003_brand_assets_email.sql first.');
    process.exit(1);
  }

  console.log('Logo uploaded:', logoPublicUrl());
}

async function applyAuthConfig() {
  if (!accessToken || !projectRef) {
    console.warn('\nSkip SMTP/templates — set SUPABASE_ACCESS_TOKEN in .env');
    console.warn('Or paste templates manually: Authentication → Email Templates');
    console.warn('Logo URL for templates:', logoPublicUrl());
    writeTemplateFiles();
    return;
  }

  const missing = ['host', 'user', 'pass', 'from'].filter((k) => !smtp[k === 'from' ? 'from' : k]);
  if (missing.length && !templatesOnly) {
    console.warn('\nSMTP incomplete — set SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM_EMAIL');
    console.warn('Continuing with templates + URL config only…');
  }

  const payload = {
    site_url: 'hms://auth/callback',
    uri_allow_list: redirectAllowList,
    ...templatesPayload(),
  };

  if (!templatesOnly && smtp.host && smtp.user && smtp.pass) {
    Object.assign(payload, {
      smtp_admin_email: smtp.from,
      smtp_sender_name: smtp.senderName,
      smtp_host: smtp.host,
      smtp_port: String(smtp.port),
      smtp_user: smtp.user,
      smtp_pass: smtp.pass,
    });
  }

  const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error('Auth config update failed:', res.status, text.slice(0, 500));
    process.exit(1);
  }

  console.log('Auth config updated (SMTP, templates, redirect URLs).');
  console.log('Dashboard: https://supabase.com/dashboard/project/' + projectRef + '/auth/templates');
}

async function main() {
  console.log('HMS auth email setup\n');

  if (!templatesOnly) {
    await uploadLogo();
  }

  if (!uploadOnly) {
    await applyAuthConfig();
  }

  console.log('\nDone. Send a test signup from the app.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
