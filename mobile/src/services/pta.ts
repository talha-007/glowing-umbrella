import * as Linking from 'expo-linking';
import { supabase } from '../lib/supabase';

export type PtaStatus =
  | 'compliant'
  | 'non_compliant'
  | 'blocked'
  | 'duplicate'
  | 'unknown';

const STATUS_KEYWORDS: { status: PtaStatus; patterns: RegExp[] }[] = [
  { status: 'compliant', patterns: [/compliant/i, /approved/i, /valid/i, /registered/i] },
  { status: 'non_compliant', patterns: [/non[- ]?compliant/i, /not approved/i, /unregistered/i] },
  { status: 'blocked', patterns: [/blocked/i, /stolen/i, /blacklist/i] },
  { status: 'duplicate', patterns: [/duplicate/i] },
];

export function parsePtaReply(text: string): PtaStatus {
  const t = text.trim();
  for (const { status, patterns } of STATUS_KEYWORDS) {
    if (patterns.some((p) => p.test(t))) return status;
  }
  return 'unknown';
}

export function ptaStatusLabel(status: PtaStatus): string {
  const labels: Record<PtaStatus, string> = {
    compliant: 'PTA compliant',
    non_compliant: 'Non-compliant',
    blocked: 'Blocked',
    duplicate: 'Duplicate IMEI',
    unknown: 'Unknown',
  };
  return labels[status];
}

export async function openPtaSms(imei: string) {
  const body = encodeURIComponent(imei);
  await Linking.openURL(`sms:8484?body=${body}`);
}

export async function openPtaWeb() {
  await Linking.openURL('https://dvs.pta.gov.pk/');
}

export async function savePtaCheck(params: {
  shopId: string;
  deviceId?: string;
  imei: string;
  status: PtaStatus;
  rawMessage?: string;
}) {
  const { error } = await supabase.from('pta_checks').insert({
    shop_id: params.shopId,
    device_id: params.deviceId ?? null,
    imei: params.imei,
    status: params.status,
    source: 'manual_app',
    raw_message: params.rawMessage ?? null,
  });
  if (error) throw error;
}

export async function getLatestPtaCheck(imei: string) {
  const { data, error } = await supabase
    .from('pta_checks')
    .select('status, raw_message, checked_at')
    .eq('imei', imei)
    .order('checked_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}
