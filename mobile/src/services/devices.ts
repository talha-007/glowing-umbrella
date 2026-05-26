import { supabase } from '../lib/supabase';
import type { Device, DeviceStatus } from '../types/database';

const deviceSelect = `
  id, shop_id, brand, model, color, condition, status,
  purchase_price, sale_price, notes, created_at,
  device_imeis ( imei, slot )
`;

type DeviceJoinRow = {
  brand: string | null;
  model: string | null;
  deleted_at: string | null;
};

function normalizeDeviceJoin(raw: unknown): DeviceJoinRow | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return (raw[0] as DeviceJoinRow | undefined) ?? null;
  return raw as DeviceJoinRow;
}

export async function listDevices(params?: {
  status?: DeviceStatus;
  search?: string;
}): Promise<Device[]> {
  let query = supabase
    .from('devices')
    .select(deviceSelect)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  if (params?.status) {
    query = query.eq('status', params.status);
  }

  const { data, error } = await query;
  if (error) throw error;

  let devices = (data ?? []) as Device[];
  const q = params?.search?.trim().toLowerCase();
  if (q) {
    devices = devices.filter((d) => {
      const label = `${d.brand ?? ''} ${d.model ?? ''}`.toLowerCase();
      const imeis = d.device_imeis?.map((i) => i.imei).join(' ') ?? '';
      return label.includes(q) || imeis.includes(q);
    });
  }
  return devices;
}

export async function getDeviceCounts(): Promise<{
  inStock: number;
  sold: number;
}> {
  const { data, error } = await supabase
    .from('devices')
    .select('status')
    .is('deleted_at', null);

  if (error) throw error;

  const rows = data ?? [];
  return {
    inStock: rows.filter((r) => r.status === 'in_stock').length,
    sold: rows.filter((r) => r.status === 'sold').length,
  };
}

export async function createDevice(params: {
  shopId: string;
  brand: string;
  model: string;
  imei1: string;
  imei2?: string;
  color?: string;
  condition?: string;
  purchasePrice?: number;
}): Promise<Device> {
  const { data: device, error: deviceError } = await supabase
    .from('devices')
    .insert({
      shop_id: params.shopId,
      brand: params.brand.trim(),
      model: params.model.trim(),
      color: params.color?.trim() || null,
      condition: params.condition?.trim() || null,
      purchase_price: params.purchasePrice ?? null,
      status: 'in_stock',
    })
    .select(deviceSelect)
    .single();

  if (deviceError) throw deviceError;

  const imeiRows = [
    { shop_id: params.shopId, device_id: device.id, imei: params.imei1, slot: 1 },
  ];
  if (params.imei2?.trim()) {
    imeiRows.push({
      shop_id: params.shopId,
      device_id: device.id,
      imei: params.imei2.trim(),
      slot: 2,
    });
  }

  const { error: imeiError } = await supabase.from('device_imeis').insert(imeiRows);
  if (imeiError) throw imeiError;

  const { data: full, error: fetchError } = await supabase
    .from('devices')
    .select(deviceSelect)
    .eq('id', device.id)
    .single();

  if (fetchError) throw fetchError;
  return full as Device;
}

export async function findImeiInShop(
  imei: string,
  excludeDeviceId?: string,
): Promise<{ deviceId: string; brand: string | null; model: string | null } | null> {
  let query = supabase
    .from('device_imeis')
    .select('device_id, devices ( brand, model, deleted_at )')
    .eq('imei', imei);

  const { data, error } = await query;
  if (error) throw error;

  for (const row of data ?? []) {
    const dev = normalizeDeviceJoin(row.devices);
    if (!dev || dev.deleted_at) continue;
    if (excludeDeviceId && row.device_id === excludeDeviceId) continue;
    return { deviceId: row.device_id, brand: dev.brand, model: dev.model };
  }
  return null;
}

export async function updateDevice(
  deviceId: string,
  shopId: string,
  params: {
    brand: string;
    model: string;
    imei1: string;
    imei2?: string;
    color?: string;
    condition?: string;
    purchasePrice?: number;
    notes?: string;
  },
): Promise<Device> {
  const { error: deviceError } = await supabase
    .from('devices')
    .update({
      brand: params.brand.trim(),
      model: params.model.trim(),
      color: params.color?.trim() || null,
      condition: params.condition?.trim() || null,
      purchase_price: params.purchasePrice ?? null,
      notes: params.notes?.trim() || null,
    })
    .eq('id', deviceId);

  if (deviceError) throw deviceError;

  const { error: deleteImeiError } = await supabase
    .from('device_imeis')
    .delete()
    .eq('device_id', deviceId);
  if (deleteImeiError) throw deleteImeiError;

  const imeiRows = [
    { shop_id: shopId, device_id: deviceId, imei: params.imei1, slot: 1 },
  ];
  if (params.imei2?.trim()) {
    imeiRows.push({
      shop_id: shopId,
      device_id: deviceId,
      imei: params.imei2.trim(),
      slot: 2,
    });
  }

  const { error: imeiError } = await supabase.from('device_imeis').insert(imeiRows);
  if (imeiError) throw imeiError;

  const device = await getDevice(deviceId);
  if (!device) throw new Error('Device not found after update');
  return device;
}

export async function updateDeviceNotes(deviceId: string, notes: string | null) {
  const { error } = await supabase.from('devices').update({ notes }).eq('id', deviceId);
  if (error) throw error;
}

export async function softDeleteDevice(deviceId: string) {
  const { error } = await supabase
    .from('devices')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', deviceId);
  if (error) throw error;
}

export async function getDevice(id: string): Promise<Device | null> {
  const { data, error } = await supabase
    .from('devices')
    .select(deviceSelect)
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data as Device | null;
}
