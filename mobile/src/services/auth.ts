import type { User } from '@supabase/supabase-js';
import { safeTrim } from '../lib/strings';
import { supabase } from '../lib/supabase';
import type { Profile, Shop } from '../types/database';

export async function signIn(email: string, password: string) {
  const normalizedEmail = safeTrim(email);
  if (!normalizedEmail) throw new Error('Email is required');
  if (!password) throw new Error('Password is required');

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signUp(input: {
  email?: string;
  password?: string;
}): Promise<{ needsEmailConfirmation: boolean; user: User }> {
  const email = safeTrim(input?.email);
  const password = input?.password ?? '';

  if (!email) throw new Error('Email is required');
  if (!password) throw new Error('Password is required');

  let data;
  let error;
  try {
    ({ data, error } = await supabase.auth.signUp({
      email,
      password,
    }));
  } catch (e) {
    throw friendlyAuthEmailError(e);
  }
  if (error) throw friendlyAuthEmailError(error);
  if (!data.user) throw new Error('Sign up failed');

  return { needsEmailConfirmation: !data.session, user: data.user };
}

export async function verifySignupOtp(email: string, token: string) {
  const normalizedEmail = safeTrim(email);
  const code = safeTrim(token);
  if (!normalizedEmail) throw new Error('Email is required');
  if (!/^\d{6}$/.test(code)) throw new Error('Enter the 6-digit code');

  const { data, error } = await supabase.auth.verifyOtp({
    email: normalizedEmail,
    token: code,
    type: 'signup',
  });
  if (error) throw friendlyAuthEmailError(error);
  return data;
}

function friendlyAuthEmailError(err: unknown): Error {
  const msg = err instanceof Error ? err.message : String(err);
  if (/rate limit/i.test(msg)) {
    return new Error('Email limit reached. Wait 1 hour.');
  }
  return err instanceof Error ? err : new Error(msg);
}

export async function completeShopSetup(params: {
  shopName?: string;
  fullName?: string;
  phone?: string;
  address?: string;
}): Promise<string> {
  const shopName = safeTrim(params?.shopName);
  if (!shopName) throw new Error('Shop name is required');

  const { data: shopId, error } = await supabase.rpc('setup_new_shop', {
    p_shop_name: shopName,
    p_phone: safeTrim(params?.phone) || null,
    p_full_name: safeTrim(params?.fullName) || null,
  });
  if (error) throw error;

  const address = safeTrim(params?.address);
  if (address) {
    const { error: addrError } = await supabase
      .from('shops')
      .update({ address })
      .eq('id', shopId as string);
    if (addrError) throw addrError;
  }

  return shopId as string;
}

export async function resendConfirmationEmail(email: string) {
  const normalizedEmail = safeTrim(email);
  if (!normalizedEmail) throw new Error('Email is required');

  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizedEmail,
  });
  if (error) throw friendlyAuthEmailError(error);
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as Profile | null;
}

export async function fetchShop(shopId: string): Promise<Shop | null> {
  const { data, error } = await supabase
    .from('shops')
    .select('id, name, phone, address, logo_path')
    .eq('id', shopId)
    .maybeSingle();

  if (error) throw error;
  return data as Shop | null;
}
