-- Mobile Shop App — initial schema (v1)
-- Includes: shops, devices, device_images, storage policies

-- Extensions
create extension if not exists "pgcrypto";

-- Enums
create type public.device_status as enum ('in_stock', 'sold', 'returned');
create type public.party_type as enum ('buyer', 'supplier', 'both');
create type public.pta_status as enum (
  'compliant',
  'non_compliant',
  'blocked',
  'duplicate',
  'unknown'
);
create type public.subscription_status as enum (
  'trialing',
  'active',
  'past_due',
  'canceled',
  'expired'
);

-- Shops
create table public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  address text,
  logo_path text,
  logo_size_bytes integer check (logo_size_bytes is null or logo_size_bytes <= 1048576),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Profiles (1:1 with auth.users, links to shop)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  shop_id uuid not null references public.shops (id) on delete cascade,
  full_name text,
  role text not null default 'owner' check (role in ('owner', 'staff', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id)
);

-- Parties (buyers / suppliers)
create table public.parties (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  type public.party_type not null default 'both',
  name text not null,
  phone text,
  cnic text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Devices
create table public.devices (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  brand text,
  model text,
  color text,
  condition text,
  status public.device_status not null default 'in_stock',
  purchase_price numeric(12, 2),
  sale_price numeric(12, 2),
  supplier_party_id uuid references public.parties (id) on delete set null,
  notes text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index devices_shop_id_idx on public.devices (shop_id);
create index devices_status_idx on public.devices (shop_id, status) where deleted_at is null;

-- IMEIs (supports dual SIM)
create table public.device_imeis (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  device_id uuid not null references public.devices (id) on delete cascade,
  imei text not null check (imei ~ '^\d{15}$'),
  slot smallint not null default 1 check (slot in (1, 2)),
  created_at timestamptz not null default now(),
  unique (shop_id, imei),
  unique (device_id, slot)
);

create index device_imeis_imei_idx on public.device_imeis (shop_id, imei);

-- Device photos (multiple per device, max 1 MB each)
create table public.device_images (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  device_id uuid not null references public.devices (id) on delete cascade,
  storage_path text not null,
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 1048576),
  mime_type text not null default 'image/jpeg'
    check (mime_type in ('image/jpeg', 'image/webp')),
  sort_order integer not null default 0,
  caption text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index device_images_device_id_idx on public.device_images (device_id, sort_order);

-- PTA checks
create table public.pta_checks (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  device_id uuid references public.devices (id) on delete set null,
  imei text not null check (imei ~ '^\d{15}$'),
  status public.pta_status not null default 'unknown',
  source text not null default 'manual_sms',
  raw_message text,
  checked_at timestamptz not null default now(),
  checked_by uuid references auth.users (id) on delete set null
);

-- Sales
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  device_id uuid not null references public.devices (id) on delete restrict,
  buyer_party_id uuid references public.parties (id) on delete set null,
  amount numeric(12, 2) not null,
  payment_method text,
  sold_at timestamptz not null default now(),
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Subscriptions (stub)
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade unique,
  status public.subscription_status not null default 'trialing',
  plan_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Helper: current user's shop_id
create or replace function public.current_shop_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select shop_id from public.profiles where id = auth.uid()
$$;

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger shops_updated_at before update on public.shops
  for each row execute function public.set_updated_at();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger parties_updated_at before update on public.parties
  for each row execute function public.set_updated_at();
create trigger devices_updated_at before update on public.devices
  for each row execute function public.set_updated_at();
create trigger subscriptions_updated_at before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- RLS
alter table public.shops enable row level security;
alter table public.profiles enable row level security;
alter table public.parties enable row level security;
alter table public.devices enable row level security;
alter table public.device_imeis enable row level security;
alter table public.device_images enable row level security;
alter table public.pta_checks enable row level security;
alter table public.sales enable row level security;
alter table public.subscriptions enable row level security;

-- Shops: members can read/update their shop
create policy "shops_select_own" on public.shops for select
  using (id = public.current_shop_id());
create policy "shops_update_own" on public.shops for update
  using (id = public.current_shop_id());

-- Profiles: own row only
create policy "profiles_select_own" on public.profiles for select
  using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update
  using (id = auth.uid());

-- Generic shop-scoped tables
create policy "parties_shop" on public.parties for all
  using (shop_id = public.current_shop_id())
  with check (shop_id = public.current_shop_id());

create policy "devices_shop" on public.devices for all
  using (shop_id = public.current_shop_id())
  with check (shop_id = public.current_shop_id());

create policy "device_imeis_shop" on public.device_imeis for all
  using (shop_id = public.current_shop_id())
  with check (shop_id = public.current_shop_id());

create policy "device_images_shop" on public.device_images for all
  using (shop_id = public.current_shop_id())
  with check (shop_id = public.current_shop_id());

create policy "pta_checks_shop" on public.pta_checks for all
  using (shop_id = public.current_shop_id())
  with check (shop_id = public.current_shop_id());

create policy "sales_shop" on public.sales for all
  using (shop_id = public.current_shop_id())
  with check (shop_id = public.current_shop_id());

create policy "subscriptions_shop" on public.subscriptions for select
  using (shop_id = public.current_shop_id());

-- Storage buckets (run in Supabase dashboard or via migration)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'device-images',
    'device-images',
    false,
    1048576,
    array['image/jpeg', 'image/webp']
  ),
  (
    'shop-logos',
    'shop-logos',
    false,
    1048576,
    array['image/jpeg', 'image/webp']
  )
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS: path must start with user's shop_id
create policy "device_images_storage_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'device-images'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );

create policy "device_images_storage_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'device-images'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );

create policy "device_images_storage_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'device-images'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );

create policy "shop_logos_storage_select"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'shop-logos'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );

create policy "shop_logos_storage_insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'shop-logos'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );

create policy "shop_logos_storage_update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'shop-logos'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );

create policy "shop_logos_storage_delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'shop-logos'
    and (storage.foldername(name))[1] = public.current_shop_id()::text
  );
