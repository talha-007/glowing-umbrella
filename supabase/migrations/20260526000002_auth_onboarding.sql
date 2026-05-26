-- Auth onboarding: create shop + profile + trial subscription for new users

create or replace function public.setup_new_shop(
  p_shop_name text,
  p_phone text default null,
  p_full_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if exists (select 1 from public.profiles where id = v_user_id) then
    raise exception 'Shop profile already exists for this user';
  end if;

  if coalesce(trim(p_shop_name), '') = '' then
    raise exception 'Shop name is required';
  end if;

  insert into public.shops (name, phone)
  values (trim(p_shop_name), nullif(trim(p_phone), ''))
  returning id into v_shop_id;

  insert into public.profiles (id, shop_id, full_name, role)
  values (v_user_id, v_shop_id, nullif(trim(p_full_name), ''), 'owner');

  insert into public.subscriptions (shop_id, status)
  values (v_shop_id, 'trialing');

  return v_shop_id;
end;
$$;

revoke all on function public.setup_new_shop(text, text, text) from public;
grant execute on function public.setup_new_shop(text, text, text) to authenticated;

-- Allow reading shop row right after creation (profile exists)
create policy "shops_insert_via_setup" on public.shops
  for insert to authenticated
  with check (true);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

create policy "subscriptions_insert_onboarding" on public.subscriptions
  for insert to authenticated
  with check (true);
