import { supabase } from '../lib/supabase';
import type { Party, PartyType } from '../types/database';

export async function listParties(type?: PartyType): Promise<Party[]> {
  let query = supabase
    .from('parties')
    .select('id, shop_id, type, name, phone, cnic, notes, created_at')
    .order('name');

  if (type) query = query.eq('type', type);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Party[];
}

export async function createParty(params: {
  shopId: string;
  name: string;
  phone?: string;
  type?: PartyType;
  cnic?: string;
  notes?: string;
}): Promise<Party> {
  const { data, error } = await supabase
    .from('parties')
    .insert({
      shop_id: params.shopId,
      name: params.name.trim(),
      phone: params.phone?.trim() || null,
      type: params.type ?? 'both',
      cnic: params.cnic?.trim() || null,
      notes: params.notes?.trim() || null,
    })
    .select('id, shop_id, type, name, phone, cnic, notes, created_at')
    .single();

  if (error) throw error;
  return data as Party;
}
