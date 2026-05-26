import { supabase } from '../lib/supabase';
import type { Shop } from '../types/database';

export async function updateShop(
  shopId: string,
  params: { name?: string; phone?: string | null; address?: string | null },
): Promise<Shop> {
  const { data, error } = await supabase
    .from('shops')
    .update({
      name: params.name?.trim(),
      phone: params.phone?.trim() || null,
      address: params.address?.trim() || null,
    })
    .eq('id', shopId)
    .select('id, name, phone, address, logo_path')
    .single();

  if (error) throw error;
  return data as Shop;
}

export async function updateProfileName(userId: string, fullName: string | null) {
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName?.trim() || null })
    .eq('id', userId);
  if (error) throw error;
}
