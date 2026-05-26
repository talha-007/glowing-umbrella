import * as Crypto from 'expo-crypto';
import { supabase } from '../lib/supabase';
import { compressImageForUpload, type CompressedImage } from '../lib/images';
import { STORAGE_BUCKETS } from '../constants/images';

export type DeviceImageRow = {
  id: string;
  device_id: string;
  storage_path: string;
  size_bytes: number;
  sort_order: number;
  caption: string | null;
  created_at: string;
};

function deviceImagePath(
  shopId: string,
  deviceId: string,
  fileId: string,
): string {
  return `${shopId}/${deviceId}/${fileId}.jpg`;
}

export async function uploadDevicePhoto(params: {
  shopId: string;
  deviceId: string;
  sourceUri: string;
  caption?: string;
  sortOrder?: number;
}): Promise<{ row: DeviceImageRow; compressed: CompressedImage }> {
  const compressed = await compressImageForUpload(params.sourceUri);
  const fileId = Crypto.randomUUID();
  const storagePath = deviceImagePath(
    params.shopId,
    params.deviceId,
    fileId,
  );

  const response = await fetch(compressed.uri);
  const blob = await response.blob();

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.deviceImages)
    .upload(storagePath, blob, {
      contentType: compressed.mimeType,
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data: row, error: insertError } = await supabase
    .from('device_images')
    .insert({
      shop_id: params.shopId,
      device_id: params.deviceId,
      storage_path: storagePath,
      size_bytes: compressed.sizeBytes,
      mime_type: compressed.mimeType,
      sort_order: params.sortOrder ?? 0,
      caption: params.caption ?? null,
    })
    .select()
    .single();

  if (insertError) {
    await supabase.storage
      .from(STORAGE_BUCKETS.deviceImages)
      .remove([storagePath]);
    throw insertError;
  }

  return { row: row as DeviceImageRow, compressed };
}

export async function listDevicePhotos(
  deviceId: string,
): Promise<DeviceImageRow[]> {
  const { data, error } = await supabase
    .from('device_images')
    .select('*')
    .eq('device_id', deviceId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as DeviceImageRow[];
}

export async function getDevicePhotoSignedUrl(
  storagePath: string,
  expiresIn = 3600,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.deviceImages)
    .createSignedUrl(storagePath, expiresIn);

  if (error) throw error;
  return data.signedUrl;
}

export async function deleteDevicePhoto(image: DeviceImageRow): Promise<void> {
  const { error: storageError } = await supabase.storage
    .from(STORAGE_BUCKETS.deviceImages)
    .remove([image.storage_path]);

  if (storageError) throw storageError;

  const { error } = await supabase
    .from('device_images')
    .delete()
    .eq('id', image.id);

  if (error) throw error;
}
