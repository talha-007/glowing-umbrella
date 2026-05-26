import { supabase } from '../lib/supabase';
import { compressImageForUpload } from '../lib/images';
import { STORAGE_BUCKETS } from '../constants/images';

export function shopLogoPath(shopId: string): string {
  return `${shopId}/logo.jpg`;
}

export async function uploadShopLogo(params: {
  shopId: string;
  sourceUri: string;
}): Promise<{ logoPath: string; sizeBytes: number }> {
  const compressed = await compressImageForUpload(params.sourceUri);
  const path = shopLogoPath(params.shopId);

  const response = await fetch(compressed.uri);
  const blob = await response.blob();

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.shopLogos)
    .upload(path, blob, {
      contentType: compressed.mimeType,
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { error: updateError } = await supabase
    .from('shops')
    .update({
      logo_path: path,
      logo_size_bytes: compressed.sizeBytes,
    })
    .eq('id', params.shopId);

  if (updateError) throw updateError;

  return { logoPath: path, sizeBytes: compressed.sizeBytes };
}

export async function getShopLogoSignedUrl(
  logoPath: string,
  expiresIn = 3600,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.shopLogos)
    .createSignedUrl(logoPath, expiresIn);

  if (error) throw error;
  return data.signedUrl;
}
