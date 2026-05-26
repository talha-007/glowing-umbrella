import { supabase } from '../lib/supabase';
import type { Sale } from '../types/database';
import type { Shop } from '../types/database';

const saleSelect = `
  id, device_id, amount, payment_method, sold_at, notes,
  devices ( brand, model, purchase_price, sale_price, device_imeis ( imei ) ),
  parties ( name, phone )
`;

export async function getSale(saleId: string): Promise<Sale | null> {
  const { data, error } = await supabase
    .from('sales')
    .select(saleSelect)
    .eq('id', saleId)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Sale | null;
}

export async function getSaleForDevice(deviceId: string): Promise<Sale | null> {
  const { data, error } = await supabase
    .from('sales')
    .select(saleSelect)
    .eq('device_id', deviceId)
    .order('sold_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as unknown as Sale | null;
}

export function formatSaleReceipt(sale: Sale, shop: Shop | null): string {
  const device = sale.devices;
  const imeis = device?.device_imeis?.map((i) => i.imei).join(', ') ?? '—';
  const lines = [
    shop?.name ?? 'HMS Shop',
    shop?.phone ? `Tel: ${shop.phone}` : null,
    shop?.address ?? null,
    '—'.repeat(28),
    'SALE RECEIPT',
    `Date: ${new Date(sale.sold_at).toLocaleString('en-PK')}`,
    `Device: ${device?.brand ?? ''} ${device?.model ?? ''}`.trim(),
    `IMEI: ${imeis}`,
    `Amount: Rs ${Number(sale.amount).toLocaleString('en-PK')}`,
    sale.payment_method ? `Payment: ${sale.payment_method}` : null,
    sale.parties?.name ? `Buyer: ${sale.parties.name}` : null,
    sale.parties?.phone ? `Phone: ${sale.parties.phone}` : null,
    sale.notes ? `Notes: ${sale.notes}` : null,
    '—'.repeat(28),
    'Thank you for your business',
  ];
  return lines.filter(Boolean).join('\n');
}

export async function listRecentSales(limit = 30): Promise<Sale[]> {
  const { data, error } = await supabase
    .from('sales')
    .select(saleSelect)
    .order('sold_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as unknown as Sale[];
}

export async function recordSale(params: {
  shopId: string;
  deviceId: string;
  amount: number;
  buyerName?: string;
  buyerPhone?: string;
  paymentMethod?: string;
  notes?: string;
}): Promise<void> {
  let buyerPartyId: string | null = null;

  if (params.buyerName?.trim()) {
    const { data: party, error: partyError } = await supabase
      .from('parties')
      .insert({
        shop_id: params.shopId,
        type: 'buyer',
        name: params.buyerName.trim(),
        phone: params.buyerPhone?.trim() || null,
      })
      .select('id')
      .single();

    if (partyError) throw partyError;
    buyerPartyId = party.id;
  }

  const { error: saleError } = await supabase.from('sales').insert({
    shop_id: params.shopId,
    device_id: params.deviceId,
    buyer_party_id: buyerPartyId,
    amount: params.amount,
    payment_method: params.paymentMethod?.trim() || null,
    notes: params.notes?.trim() || null,
  });

  if (saleError) throw saleError;

  const { error: deviceError } = await supabase
    .from('devices')
    .update({ status: 'sold', sale_price: params.amount })
    .eq('id', params.deviceId);

  if (deviceError) throw deviceError;
}

export async function getSalesSummary(): Promise<{
  todayCount: number;
  todayTotal: number;
}> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from('sales')
    .select('amount, sold_at')
    .gte('sold_at', start.toISOString());

  if (error) throw error;

  const rows = data ?? [];
  return {
    todayCount: rows.length,
    todayTotal: rows.reduce((sum, r) => sum + Number(r.amount), 0),
  };
}
