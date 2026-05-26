export type PartyType = 'buyer' | 'supplier' | 'both';

export type Party = {
  id: string;
  shop_id: string;
  type: PartyType;
  name: string;
  phone: string | null;
  cnic: string | null;
  notes: string | null;
  created_at: string;
};

export type DeviceStatus = 'in_stock' | 'sold' | 'returned';

export type Shop = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  logo_path: string | null;
};

export type Profile = {
  id: string;
  shop_id: string;
  full_name: string | null;
  role: string;
};

export type Device = {
  id: string;
  shop_id: string;
  brand: string | null;
  model: string | null;
  color: string | null;
  condition: string | null;
  status: DeviceStatus;
  purchase_price: number | null;
  sale_price: number | null;
  notes: string | null;
  created_at: string;
  device_imeis?: { imei: string; slot: number }[];
};

export type Sale = {
  id: string;
  device_id: string;
  amount: number;
  payment_method: string | null;
  sold_at: string;
  notes: string | null;
  devices?: {
    brand: string | null;
    model: string | null;
    purchase_price: number | null;
    sale_price: number | null;
    device_imeis?: { imei: string }[];
  };
  parties?: { name: string; phone: string | null } | null;
};
