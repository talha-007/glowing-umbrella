import * as Linking from 'expo-linking';

import type { EmailOtpType } from '@supabase/supabase-js';

import { supabase } from './supabase';



export const AUTH_CALLBACK_PATH = 'auth/callback';



export function getAuthRedirectUrl(): string {
  try {
    const url = Linking.createURL(AUTH_CALLBACK_PATH);
    if (typeof url === 'string' && url.length > 0) return url;
  } catch {
    // fall through
  }
  return 'hms://auth/callback';
}



function parseUrlParams(url: string): Record<string, string> {

  const out: Record<string, string> = {};

  const ingest = (segment: string | undefined) => {

    if (!segment) return;

    for (const pair of segment.split('&')) {

      const eq = pair.indexOf('=');

      if (eq === -1) continue;

      const key = decodeURIComponent(pair.slice(0, eq));

      const val = decodeURIComponent(pair.slice(eq + 1));

      if (key) out[key] = val;

    }

  };

  ingest(url.split('?')[1]?.split('#')[0]);

  if (url.includes('#')) ingest(url.split('#').slice(1).join('#'));

  return out;

}



function isAuthCallbackUrl(url: string): boolean {

  return (

    url.includes(AUTH_CALLBACK_PATH) ||

    url.includes('access_token=') ||

    url.includes('token_hash=') ||

    url.includes('type=signup') ||

    url.includes('type=email')

  );

}



export async function handleAuthCallbackUrl(url: string): Promise<boolean> {

  if (!url || !isAuthCallbackUrl(url)) return false;



  const params = parseUrlParams(url);

  if (params.error) {

    throw new Error(params.error_description || params.error);

  }



  if (params.access_token && params.refresh_token) {

    const { error } = await supabase.auth.setSession({

      access_token: params.access_token,

      refresh_token: params.refresh_token,

    });

    if (error) throw error;

    return true;

  }



  if (params.token_hash) {

    const type = (params.type || 'email') as EmailOtpType;

    const { error } = await supabase.auth.verifyOtp({ token_hash: params.token_hash, type });

    if (error) throw error;

    return true;

  }



  if (params.code) {

    const { error } = await supabase.auth.exchangeCodeForSession(params.code);

    if (error) throw error;

    return true;

  }



  return false;

}

