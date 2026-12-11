-- GENERATED FILE: setup-fresh.sql
-- One-shot setup for a clean Supabase project: reset legacy schema, apply all
-- migrations in order, then load the Shi Boss catalog seed.
-- Paste the whole file into the Supabase SQL Editor and run it once.
-- Source of truth stays in supabase/*.sql; regenerate instead of editing this.
-- ============================================================
-- FROM: reset-legacy-schema.sql
-- ============================================================
-- Reset the legacy schema left over from the earlier iteration of this project
-- (tables `categories` + `menu_items(category_id, family, is_published, ...)`).
--
-- DESTRUCTIVE: deletes every existing menu row and order that lives in the old
-- schema. Run this only once, before the migrations in supabase/migrations.
-- The current schema is rebuilt by:
--   202611120001_initial_ordering.sql
--   202612060001_menu_catalog_v2.sql
--   202612060002_menu_images.sql
--   202612060003_dining_tables.sql
--   seed.sql

drop table if exists public.order_items cascade;
drop table if exists public.payments cascade;
drop table if exists public.orders cascade;
drop table if exists public.menu_items cascade;
drop table if exists public.categories cascade;
drop table if exists public.admin_users cascade;
drop sequence if exists public.shiboss_order_number_seq cascade;

-- Drop helper/RPC functions from earlier attempts (extension-owned ones are kept).
do $$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as signature
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      and not exists (
        select 1 from pg_depend d
        where d.objid = p.oid and d.deptype in ('e', 'i')
      )
  loop
    execute format('drop function if exists %s cascade', r.signature);
  end loop;
end;
$$;

-- Storage policies survive table drops, so clear the ones the migrations create.
drop policy if exists "customers can upload proof to an order path" on storage.objects;
drop policy if exists "admins can read transfer proofs" on storage.objects;
drop policy if exists "admins can manage transfer proofs" on storage.objects;
drop policy if exists "public can read menu images" on storage.objects;
drop policy if exists "admins can upload menu images" on storage.objects;
drop policy if exists "admins can update menu images" on storage.objects;
drop policy if exists "admins can delete menu images" on storage.objects;


-- ============================================================
-- FROM: migrations\202611120001_initial_ordering.sql
-- ============================================================
create extension if not exists pgcrypto;
-- On Supabase, extensions (pgcrypto's digest()) live in the `extensions` schema,
-- so every function below pins `search_path = public, extensions`.

create sequence if not exists public.shiboss_order_number_seq;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('Kasir Utama', 'Manajer Outlet', 'Barista / Dapur')),
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id text primary key check (length(id) between 1 and 80),
  code text not null unique check (length(code) between 1 and 32),
  name text not null check (length(name) between 1 and 160),
  category text not null check (category in ('Special Susu', 'Milkshake', 'Minuman Lainnya', 'Food', 'Snack', 'Tambahan', 'Varian Telur')),
  price integer not null check (price > 0),
  description text not null default '',
  image_url text not null default '',
  is_available boolean not null default true,
  is_customer_visible boolean not null default false,
  is_popular boolean not null default false,
  is_bestseller boolean not null default false,
  badge text,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  customer_access_token_hash text not null,
  order_number text not null unique default ('#SB-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.shiboss_order_number_seq')::text, 6, '0')),
  table_number text not null check (table_number ~ '^[0-9]{1,3}$'),
  customer_name text not null default '' check (length(customer_name) <= 120),
  subtotal integer not null check (subtotal >= 0),
  tax integer not null default 0 check (tax >= 0),
  discount integer not null default 0 check (discount >= 0),
  total integer not null check (total >= 0),
  payment_method text not null check (payment_method in ('qris', 'cash')),
  payment_status text not null check (payment_status in ('menunggu_verifikasi', 'terverifikasi', 'ditolak', 'menunggu_tunai', 'tunai_lunas')),
  order_status text not null default 'menunggu' check (order_status in ('menunggu', 'dikonfirmasi', 'diracik', 'selesai', 'dibatalkan')),
  kitchen_notes text not null default '' check (length(kitchen_notes) <= 1000),
  transfer_proof_path text,
  cancellation_reason text,
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (total = subtotal + tax - discount)
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id text references public.menu_items(id) on delete set null,
  item_name text not null,
  category text not null,
  quantity integer not null check (quantity between 1 and 20),
  unit_price integer not null check (unit_price > 0),
  subtotal integer not null check (subtotal = quantity * unit_price),
  modifier jsonb not null default '{}'::jsonb,
  notes text not null default '' check (length(notes) <= 500)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  amount integer not null check (amount >= 0),
  status text not null check (status in ('menunggu_verifikasi', 'terverifikasi', 'ditolak', 'menunggu_tunai', 'tunai_lunas')),
  rrn text,
  issuer text,
  terminal_id text,
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  rejection_reason text,
  transfer_proof_path text,
  created_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (order_status, payment_status);
create index if not exists order_items_order_id_idx on public.order_items (order_id);
create index if not exists payments_status_created_at_idx on public.payments (status, created_at desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.admin_users enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;

drop policy if exists "admin users can read own authorization" on public.admin_users;
create policy "admin users can read own authorization" on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "public can read available customer menu" on public.menu_items;
create policy "public can read available customer menu" on public.menu_items
  for select to anon, authenticated using (is_customer_visible and is_available);
drop policy if exists "admins can read full menu" on public.menu_items;
create policy "admins can read full menu" on public.menu_items
  for select to authenticated using (public.is_admin());
drop policy if exists "admins can insert menu" on public.menu_items;
create policy "admins can insert menu" on public.menu_items
  for insert to authenticated with check (public.is_admin());
drop policy if exists "admins can update menu" on public.menu_items;
create policy "admins can update menu" on public.menu_items
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins can delete menu" on public.menu_items;
create policy "admins can delete menu" on public.menu_items
  for delete to authenticated using (public.is_admin());

drop policy if exists "admins can read orders" on public.orders;
create policy "admins can read orders" on public.orders
  for select to authenticated using (public.is_admin());
drop policy if exists "admins can update orders" on public.orders;
create policy "admins can update orders" on public.orders
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins can read order items" on public.order_items;
create policy "admins can read order items" on public.order_items
  for select to authenticated using (public.is_admin());
drop policy if exists "admins can read payments" on public.payments;
create policy "admins can read payments" on public.payments
  for select to authenticated using (public.is_admin());
drop policy if exists "admins can update payments" on public.payments;
create policy "admins can update payments" on public.payments
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.admin_users, public.menu_items, public.orders, public.order_items, public.payments from anon, authenticated;
grant select on public.admin_users to authenticated;
grant select on public.orders, public.order_items, public.payments to authenticated;
grant update (order_status, cancellation_reason, payment_status, verified_by, verified_at, transfer_proof_path) on public.orders to authenticated;
grant update (status, rrn, issuer, terminal_id, verified_by, verified_at, rejection_reason, transfer_proof_path) on public.payments to authenticated;
grant select, insert, update, delete on public.menu_items to authenticated;
grant select on public.menu_items to anon;

create or replace function public.create_dine_in_order(
  p_table_number text,
  p_customer_name text,
  p_kitchen_notes text,
  p_payment_method text,
  p_request_id uuid,
  p_customer_access_token text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_order_id uuid := gen_random_uuid();
  v_order_number text;
  v_item jsonb;
  v_menu public.menu_items%rowtype;
  v_quantity integer;
  v_toppings jsonb;
  v_unit_price integer;
  v_subtotal integer := 0;
  v_payment_status text;
  v_item_count integer;
  v_snapshots jsonb := '[]'::jsonb;
  v_existing public.orders%rowtype;
begin
  if p_table_number is null or p_table_number !~ '^[0-9]{1,3}$' then
    raise exception 'Nomor meja tidak valid' using errcode = '22023';
  end if;
  if p_payment_method is null or p_payment_method not in ('qris', 'cash') then
    raise exception 'Metode pembayaran tidak valid' using errcode = '22023';
  end if;
  if p_request_id is null or p_customer_access_token is null or p_customer_access_token !~ '^[0-9a-f]{64}$' then
    raise exception 'Token pesanan tidak valid' using errcode = '22023';
  end if;
  select * into v_existing from public.orders where request_id = p_request_id;
  if found then
    if v_existing.customer_access_token_hash <> encode(digest(p_customer_access_token, 'sha256'), 'hex') then
      raise exception 'Token pesanan tidak sesuai' using errcode = '42501';
    end if;
    return jsonb_build_object(
      'id', v_existing.id,
      'order_number', v_existing.order_number,
      'subtotal', v_existing.subtotal,
      'total', v_existing.total,
      'payment_status', v_existing.payment_status,
      'items', coalesce((select jsonb_agg(jsonb_build_object(
        'menu_item_id', oi.menu_item_id, 'item_name', oi.item_name, 'category', oi.category,
        'quantity', oi.quantity, 'unit_price', oi.unit_price, 'subtotal', oi.subtotal,
        'modifier', oi.modifier, 'notes', oi.notes
      )) from public.order_items oi where oi.order_id = v_existing.id), '[]'::jsonb)
    );
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Daftar item tidak valid' using errcode = '22023';
  end if;
  v_item_count := jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > 30 then
    raise exception 'Jumlah jenis menu tidak valid' using errcode = '22023';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > 20 then
      raise exception 'Jumlah item tidak valid' using errcode = '22023';
    end if;
    select * into v_menu from public.menu_items
      where id = v_item->>'menu_item_id' and is_available and is_customer_visible;
    if not found then
      raise exception 'Menu tidak tersedia' using errcode = '22023';
    end if;
    v_toppings := coalesce(v_item->'modifier'->'toppings', '[]'::jsonb);
    if jsonb_typeof(v_toppings) <> 'array' or jsonb_array_length(v_toppings) > 5 then
      raise exception 'Tambahan menu tidak valid' using errcode = '22023';
    end if;
    v_unit_price := v_menu.price + (jsonb_array_length(v_toppings) * 3000);
    v_subtotal := v_subtotal + (v_unit_price * v_quantity);
    v_snapshots := v_snapshots || jsonb_build_array(jsonb_build_object(
      'menu_item_id', v_menu.id,
      'item_name', v_menu.name,
      'category', v_menu.category,
      'quantity', v_quantity,
      'unit_price', v_unit_price,
      'subtotal', v_quantity * v_unit_price,
      'modifier', coalesce(v_item->'modifier', '{}'::jsonb),
      'notes', left(coalesce(v_item->>'notes', ''), 500)
    ));
  end loop;

  v_payment_status := case when p_payment_method = 'cash' then 'menunggu_tunai' else 'menunggu_verifikasi' end;
  insert into public.orders (id, request_id, customer_access_token_hash, table_number, customer_name, subtotal, tax, discount, total, payment_method, payment_status, order_status, kitchen_notes)
  values (v_order_id, p_request_id, encode(digest(p_customer_access_token, 'sha256'), 'hex'), p_table_number, coalesce(left(p_customer_name, 120), ''), v_subtotal, 0, 0, v_subtotal, p_payment_method, v_payment_status, 'menunggu', left(coalesce(p_kitchen_notes, ''), 1000))
  returning order_number into v_order_number;

  for v_item in select value from jsonb_array_elements(v_snapshots)
  loop
    insert into public.order_items (order_id, menu_item_id, item_name, category, quantity, unit_price, subtotal, modifier, notes)
    values (v_order_id, v_item->>'menu_item_id', v_item->>'item_name', v_item->>'category', (v_item->>'quantity')::integer, (v_item->>'unit_price')::integer, (v_item->>'subtotal')::integer, v_item->'modifier', v_item->>'notes');
  end loop;

  insert into public.payments (order_id, amount, status)
  values (v_order_id, v_subtotal, v_payment_status);

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'total', v_subtotal,
    'payment_status', v_payment_status,
    'items', v_snapshots
  );
end;
$$;

revoke all on function public.create_dine_in_order(text, text, text, text, uuid, text, jsonb) from public;
grant execute on function public.create_dine_in_order(text, text, text, text, uuid, text, jsonb) to anon, authenticated;

create or replace function public.get_customer_order(p_order_id uuid, p_customer_access_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, extensions
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found or p_customer_access_token is null or p_customer_access_token !~ '^[0-9a-f]{64}$'
    or v_order.customer_access_token_hash <> encode(digest(p_customer_access_token, 'sha256'), 'hex') then
    raise exception 'Pesanan tidak ditemukan' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'table_number', v_order.table_number,
    'customer_name', v_order.customer_name,
    'subtotal', v_order.subtotal,
    'total', v_order.total,
    'payment_method', v_order.payment_method,
    'payment_status', v_order.payment_status,
    'order_status', v_order.order_status,
    'kitchen_notes', v_order.kitchen_notes,
    'transfer_proof_path', v_order.transfer_proof_path,
    'created_at', v_order.created_at,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'menu_item_id', oi.menu_item_id, 'item_name', oi.item_name, 'category', oi.category,
      'quantity', oi.quantity, 'unit_price', oi.unit_price, 'subtotal', oi.subtotal,
      'modifier', oi.modifier, 'notes', oi.notes
    )) from public.order_items oi where oi.order_id = v_order.id), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.get_customer_order(uuid, text) from public;
grant execute on function public.get_customer_order(uuid, text) to anon, authenticated;

create or replace function public.submit_transfer_proof(p_order_id uuid, p_customer_access_token text, p_object_path text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found or p_customer_access_token is null or p_customer_access_token !~ '^[0-9a-f]{64}$'
    or v_order.customer_access_token_hash <> encode(digest(p_customer_access_token, 'sha256'), 'hex')
    or v_order.payment_method <> 'qris'
    or v_order.payment_status not in ('menunggu_verifikasi', 'ditolak')
    or p_object_path !~ ('^' || p_order_id::text || '/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$') then
    raise exception 'Bukti pembayaran tidak dapat dikaitkan ke pesanan' using errcode = '42501';
  end if;
  update public.orders set transfer_proof_path = p_object_path, payment_status = 'menunggu_verifikasi' where id = p_order_id;
  update public.payments set transfer_proof_path = p_object_path, status = 'menunggu_verifikasi', rejection_reason = null where order_id = p_order_id;
end;
$$;
revoke all on function public.submit_transfer_proof(uuid, text, text) from public;
grant execute on function public.submit_transfer_proof(uuid, text, text) to anon, authenticated;

create or replace function public.admin_set_order_status(p_order_id uuid, p_status text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then
    raise exception 'Admin diperlukan' using errcode = '42501';
  end if;
  if p_status not in ('menunggu', 'dikonfirmasi', 'diracik', 'selesai', 'dibatalkan')
    or (p_status = 'dibatalkan' and nullif(trim(p_reason), '') is null) then
    raise exception 'Perubahan status tidak valid' using errcode = '22023';
  end if;
  update public.orders
    set order_status = p_status,
        cancellation_reason = case when p_status = 'dibatalkan' then left(trim(p_reason), 500) else cancellation_reason end
    where id = p_order_id;
  if not found then raise exception 'Pesanan tidak ditemukan' using errcode = 'P0002'; end if;
end;
$$;
revoke all on function public.admin_set_order_status(uuid, text, text) from public;
grant execute on function public.admin_set_order_status(uuid, text, text) to authenticated;

create or replace function public.admin_update_qris(
  p_order_id uuid,
  p_status text,
  p_reason text default null,
  p_rrn text default null,
  p_issuer text default null,
  p_terminal_id text default null
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then raise exception 'Admin diperlukan' using errcode = '42501'; end if;
  if p_status not in ('terverifikasi', 'ditolak')
    or (p_status = 'ditolak' and nullif(trim(p_reason), '') is null) then
    raise exception 'Status verifikasi tidak valid' using errcode = '22023';
  end if;
  update public.payments set
    status = p_status,
    rejection_reason = case when p_status = 'ditolak' then left(trim(p_reason), 500) else null end,
    rrn = coalesce(nullif(trim(p_rrn), ''), rrn),
    issuer = coalesce(nullif(trim(p_issuer), ''), issuer),
    terminal_id = coalesce(nullif(trim(p_terminal_id), ''), terminal_id),
    verified_by = auth.uid(),
    verified_at = now()
  where order_id = p_order_id and status in ('menunggu_verifikasi', 'ditolak');
  if not found then raise exception 'Pembayaran tidak ditemukan atau sudah diverifikasi' using errcode = 'P0002'; end if;
  update public.orders set
    payment_status = p_status,
    order_status = case when p_status = 'ditolak' then 'dibatalkan' when order_status = 'menunggu' then 'dikonfirmasi' else order_status end,
    cancellation_reason = case when p_status = 'ditolak' then 'QRIS Ditolak: ' || left(trim(p_reason), 500) else cancellation_reason end,
    verified_by = auth.uid(),
    verified_at = now()
  where id = p_order_id;
end;
$$;
revoke all on function public.admin_update_qris(uuid, text, text, text, text, text) from public;
grant execute on function public.admin_update_qris(uuid, text, text, text, text, text) to authenticated;

create or replace function public.admin_mark_cash_paid(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then raise exception 'Admin diperlukan' using errcode = '42501'; end if;
  update public.payments set status = 'tunai_lunas', verified_by = auth.uid(), verified_at = now()
  where order_id = p_order_id and status = 'menunggu_tunai'
    and exists (select 1 from public.orders where id = p_order_id and payment_method = 'cash');
  if not found then raise exception 'Pembayaran tunai tidak ditemukan atau sudah diproses' using errcode = 'P0002'; end if;
  update public.orders set payment_status = 'tunai_lunas', verified_by = auth.uid(), verified_at = now()
  where id = p_order_id and payment_method = 'cash';
end;
$$;
revoke all on function public.admin_mark_cash_paid(uuid) from public;
grant execute on function public.admin_mark_cash_paid(uuid) to authenticated;

create or replace function public.can_upload_transfer_proof(object_name text)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from public.orders o
    where o.id::text = split_part(object_name, '/', 1)
      and o.payment_method = 'qris'
      and o.payment_status in ('menunggu_verifikasi', 'ditolak')
      and split_part(object_name, '/', 2) ~* '^[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
  );
$$;
revoke all on function public.can_upload_transfer_proof(text) from public;
grant execute on function public.can_upload_transfer_proof(text) to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('transfer-proofs', 'transfer-proofs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "customers can upload proof to an order path" on storage.objects;
create policy "customers can upload proof to an order path" on storage.objects
  for insert to anon, authenticated with check (
    bucket_id = 'transfer-proofs'
    and public.can_upload_transfer_proof(name)
  );
drop policy if exists "admins can read transfer proofs" on storage.objects;
create policy "admins can read transfer proofs" on storage.objects
  for select to authenticated using (bucket_id = 'transfer-proofs' and public.is_admin());
drop policy if exists "admins can manage transfer proofs" on storage.objects;
create policy "admins can manage transfer proofs" on storage.objects
  for delete to authenticated using (bucket_id = 'transfer-proofs' and public.is_admin());


-- ============================================================
-- FROM: migrations\202612060001_menu_catalog_v2.sql
-- ============================================================
-- Menu catalog v2: new customer-facing category set, per-item customization and
-- server-side option pricing.

alter table public.menu_items drop constraint if exists menu_items_category_check;

alter table public.menu_items
  add constraint menu_items_category_check
  check (category in ('Special Susu', 'Milkshake', 'Minuman Lainnya', 'Varian Telur', 'Snack', 'Food'));

alter table public.menu_items
  add column if not exists option_groups jsonb not null default '[]'::jsonb;

alter table public.menu_items drop constraint if exists menu_items_option_groups_array_check;

alter table public.menu_items
  add constraint menu_items_option_groups_array_check
  check (jsonb_typeof(option_groups) = 'array');

-- Prices are derived from menu_items and its option_groups, never from the client.
create or replace function public.create_dine_in_order(
  p_table_number text,
  p_customer_name text,
  p_kitchen_notes text,
  p_payment_method text,
  p_request_id uuid,
  p_customer_access_token text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_order_id uuid := gen_random_uuid();
  v_order_number text;
  v_item jsonb;
  v_menu public.menu_items%rowtype;
  v_quantity integer;
  v_selections jsonb;
  v_selection jsonb;
  v_group jsonb;
  v_option jsonb;
  v_group_counts jsonb;
  v_group_count integer;
  v_normalized jsonb;
  v_option_extra integer;
  v_unit_price integer;
  v_subtotal integer := 0;
  v_payment_status text;
  v_item_count integer;
  v_snapshots jsonb := '[]'::jsonb;
  v_existing public.orders%rowtype;
begin
  if p_table_number is null or p_table_number !~ '^[0-9]{1,3}$' then
    raise exception 'Nomor meja tidak valid' using errcode = '22023';
  end if;
  if p_payment_method is null or p_payment_method not in ('qris', 'cash') then
    raise exception 'Metode pembayaran tidak valid' using errcode = '22023';
  end if;
  if p_request_id is null or p_customer_access_token is null or p_customer_access_token !~ '^[0-9a-f]{64}$' then
    raise exception 'Token pesanan tidak valid' using errcode = '22023';
  end if;
  select * into v_existing from public.orders where request_id = p_request_id;
  if found then
    if v_existing.customer_access_token_hash <> encode(digest(p_customer_access_token, 'sha256'), 'hex') then
      raise exception 'Token pesanan tidak sesuai' using errcode = '42501';
    end if;
    return jsonb_build_object(
      'id', v_existing.id,
      'order_number', v_existing.order_number,
      'subtotal', v_existing.subtotal,
      'total', v_existing.total,
      'payment_status', v_existing.payment_status,
      'items', coalesce((select jsonb_agg(jsonb_build_object(
        'menu_item_id', oi.menu_item_id, 'item_name', oi.item_name, 'category', oi.category,
        'quantity', oi.quantity, 'unit_price', oi.unit_price, 'subtotal', oi.subtotal,
        'modifier', oi.modifier, 'notes', oi.notes
      )) from public.order_items oi where oi.order_id = v_existing.id), '[]'::jsonb)
    );
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Daftar item tidak valid' using errcode = '22023';
  end if;
  v_item_count := jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > 30 then
    raise exception 'Jumlah jenis menu tidak valid' using errcode = '22023';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > 20 then
      raise exception 'Jumlah item tidak valid' using errcode = '22023';
    end if;
    select * into v_menu from public.menu_items
      where id = v_item->>'menu_item_id' and is_available and is_customer_visible;
    if not found then
      raise exception 'Menu tidak tersedia' using errcode = '22023';
    end if;

    v_selections := coalesce(v_item->'modifier'->'selections', '[]'::jsonb);
    if jsonb_typeof(v_selections) <> 'array' or jsonb_array_length(v_selections) > 20 then
      raise exception 'Pilihan menu tidak valid' using errcode = '22023';
    end if;

    v_unit_price := v_menu.price;
    v_group_counts := '{}'::jsonb;
    v_normalized := '[]'::jsonb;

    for v_selection in select value from jsonb_array_elements(v_selections)
    loop
      select value into v_group
        from jsonb_array_elements(v_menu.option_groups) as groups(value)
        where value->>'id' = v_selection->>'groupId'
        limit 1;
      if v_group is null then
        raise exception 'Kelompok pilihan menu tidak dikenal' using errcode = '22023';
      end if;

      select value into v_option
        from jsonb_array_elements(coalesce(v_group->'options', '[]'::jsonb)) as options(value)
        where value->>'id' = v_selection->>'optionId'
        limit 1;
      if v_option is null then
        raise exception 'Pilihan menu tidak dikenal' using errcode = '22023';
      end if;

      v_group_count := coalesce((v_group_counts->>(v_group->>'id'))::integer, 0) + 1;
      if v_group->>'selection' = 'single' and v_group_count > 1 then
        raise exception 'Pilihan % hanya boleh satu', v_group->>'name' using errcode = '22023';
      end if;
      v_group_counts := jsonb_set(v_group_counts, array[v_group->>'id'], to_jsonb(v_group_count));

      v_option_extra := coalesce((v_option->>'price_delta')::integer, 0);
      v_unit_price := v_unit_price + v_option_extra;
      v_normalized := v_normalized || jsonb_build_array(jsonb_build_object(
        'groupId', v_group->>'id',
        'groupName', v_group->>'name',
        'optionId', v_option->>'id',
        'optionName', v_option->>'name',
        'priceDelta', v_option_extra
      ));
    end loop;

    for v_group in select value from jsonb_array_elements(v_menu.option_groups)
    loop
      if coalesce((v_group->>'required')::boolean, false)
         and coalesce((v_group_counts->>(v_group->>'id'))::integer, 0) = 0 then
        raise exception 'Pilihan % wajib diisi', v_group->>'name' using errcode = '22023';
      end if;
    end loop;

    v_subtotal := v_subtotal + (v_unit_price * v_quantity);
    v_snapshots := v_snapshots || jsonb_build_array(jsonb_build_object(
      'menu_item_id', v_menu.id,
      'item_name', v_menu.name,
      'category', v_menu.category,
      'quantity', v_quantity,
      'unit_price', v_unit_price,
      'subtotal', v_quantity * v_unit_price,
      'modifier', jsonb_build_object('selections', v_normalized),
      'notes', left(coalesce(v_item->>'notes', ''), 500)
    ));
  end loop;

  v_payment_status := case when p_payment_method = 'cash' then 'menunggu_tunai' else 'menunggu_verifikasi' end;
  insert into public.orders (id, request_id, customer_access_token_hash, table_number, customer_name, subtotal, tax, discount, total, payment_method, payment_status, order_status, kitchen_notes)
  values (v_order_id, p_request_id, encode(digest(p_customer_access_token, 'sha256'), 'hex'), p_table_number, coalesce(left(p_customer_name, 120), ''), v_subtotal, 0, 0, v_subtotal, p_payment_method, v_payment_status, 'menunggu', left(coalesce(p_kitchen_notes, ''), 1000))
  returning order_number into v_order_number;

  for v_item in select value from jsonb_array_elements(v_snapshots)
  loop
    insert into public.order_items (order_id, menu_item_id, item_name, category, quantity, unit_price, subtotal, modifier, notes)
    values (v_order_id, v_item->>'menu_item_id', v_item->>'item_name', v_item->>'category', (v_item->>'quantity')::integer, (v_item->>'unit_price')::integer, (v_item->>'subtotal')::integer, v_item->'modifier', v_item->>'notes');
  end loop;

  insert into public.payments (order_id, amount, status)
  values (v_order_id, v_subtotal, v_payment_status);

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'total', v_subtotal,
    'payment_status', v_payment_status,
    'items', v_snapshots
  );
end;
$$;


-- ============================================================
-- FROM: migrations\202612060002_menu_images.sql
-- ============================================================
-- Public menu photos uploaded from the admin dashboard.
-- Files live in the public `menu-images` bucket; the resulting public URL is
-- stored in public.menu_items.image_url.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public can read menu images" on storage.objects;
drop policy if exists "public can read menu images" on storage.objects;
create policy "public can read menu images" on storage.objects
  for select using (bucket_id = 'menu-images');

drop policy if exists "admins can upload menu images" on storage.objects;
drop policy if exists "admins can upload menu images" on storage.objects;
create policy "admins can upload menu images" on storage.objects
  for insert to authenticated with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "admins can update menu images" on storage.objects;
drop policy if exists "admins can update menu images" on storage.objects;
create policy "admins can update menu images" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-images' and public.is_admin())
  with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "admins can delete menu images" on storage.objects;
drop policy if exists "admins can delete menu images" on storage.objects;
create policy "admins can delete menu images" on storage.objects
  for delete to authenticated using (bucket_id = 'menu-images' and public.is_admin());


-- ============================================================
-- FROM: migrations\202612060003_dining_tables.sql
-- ============================================================
-- Table availability for dine-in ordering.
-- The customer picks a table from the active rows in this table (see
-- src/lib/tableRepository.ts); nothing about the table list is hardcoded in the
-- app anymore. Set `is_active = false` to take a table out of the picker.
--
-- The table already existed in the first Supabase project of this repo, so this
-- migration is written to be idempotent for both fresh and existing databases.

create table if not exists public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (length(code) between 1 and 40),
  label text not null check (length(label) between 1 and 80),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.dining_tables (code, label, is_active)
values
  ('meja-01', 'Meja #01', true),
  ('meja-02', 'Meja #02', true),
  ('meja-03', 'Meja #03', true),
  ('meja-04', 'Meja #04', true),
  ('meja-05', 'Meja #05', true),
  ('meja-06', 'Meja #06', true),
  ('meja-07', 'Meja #07', true),
  ('meja-08', 'Meja #08', true),
  ('meja-09', 'Meja #09', true),
  ('meja-10', 'Meja #10', true),
  ('meja-11', 'Meja #11', true),
  ('meja-12', 'Meja #12', true),
  ('meja-13', 'Meja #13', true),
  ('meja-14', 'Meja #14', true),
  ('meja-15', 'Meja #15', true)
on conflict (code) do nothing;

alter table public.dining_tables enable row level security;

drop policy if exists "public can read active tables" on public.dining_tables;
drop policy if exists "admins can read all tables" on public.dining_tables;
drop policy if exists "admins can insert tables" on public.dining_tables;
drop policy if exists "admins can update tables" on public.dining_tables;
drop policy if exists "admins can delete tables" on public.dining_tables;

drop policy if exists "public can read active tables" on public.dining_tables;
create policy "public can read active tables" on public.dining_tables
  for select to anon, authenticated using (is_active);
drop policy if exists "admins can read all tables" on public.dining_tables;
create policy "admins can read all tables" on public.dining_tables
  for select to authenticated using (public.is_admin());
drop policy if exists "admins can insert tables" on public.dining_tables;
create policy "admins can insert tables" on public.dining_tables
  for insert to authenticated with check (public.is_admin());
drop policy if exists "admins can update tables" on public.dining_tables;
create policy "admins can update tables" on public.dining_tables
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins can delete tables" on public.dining_tables;
create policy "admins can delete tables" on public.dining_tables
  for delete to authenticated using (public.is_admin());

revoke all on public.dining_tables from anon, authenticated;
grant select on public.dining_tables to anon;
grant select, insert, update, delete on public.dining_tables to authenticated;


-- ============================================================
-- FROM: seed.sql
-- ============================================================
-- Shi Boss menu catalog (v2, sourced from menu-shiboss.pdf).
-- Re-running this file updates existing rows, so it is safe to apply after menu changes.
delete from public.menu_items
where id not in ('susu-murni', 'susu-coklat', 'susu-kopi', 'susu-tape-hijau', 'susu-vanilla', 'susu-strawberry', 'susu-melon', 'susu-mangga', 'susu-durian', 'susu-pandan', 'susu-mocca', 'susu-hazelnut', 'susu-redvelvet', 'susu-pisang', 'susu-oreo', 'susu-greentea', 'susu-taro', 'susu-madu', 'susu-madu-jahe', 'susu-jahe-gepuk', 'americano', 'americano-peach', 'americano-honey-berry', 'es-teler', 'susu-telur', 'susu-telur-madu', 'stm-jahe', 'stm-coklat', 'stm-kopi', 'teh', 'teh-kampul', 'teh-tarik', 'teh-jahe', 'soda-gembira', 'jeruk', 'le-minerale', 'milkshake-murni', 'milkshake-coklat', 'milkshake-kopi', 'milkshake-vanilla', 'milkshake-strawberry', 'milkshake-melon', 'milkshake-mangga', 'milkshake-durian', 'milkshake-pandan', 'milkshake-mocca', 'milkshake-hazelnut', 'milkshake-redvelvet', 'milkshake-pisang', 'milkshake-oreo', 'milkshake-greentea', 'milkshake-taro', 'milkshake-regal', 'creamy-jasuke', 'sosis-ayam', 'nugget', 'otak-otak', 'french-fries', 'tempura', 'telur-gulung', 'mendoan', 'pisang-goreng', 'pisang-bakar', 'singkong-goreng', 'sempol', 'dimsum-ayam', 'pentol-kriwil', 'risol-smoke-beef', 'mix-platter', 'nasi-goreng-putih', 'nasi-telur-nori', 'nasi-telur-usus', 'nasi-teri-bawang', 'roti-coklat', 'roti-keju', 'roti-madu', 'roti-coklat-madu', 'roti-coklat-keju', 'roti-strawberry', 'roti-blueberry', 'roti-srikaya', 'roti-smoke-beef-telur', 'milk-bath-kukus', 'indomie-rebus-goreng', 'indomie-kuah-susu', 'indomie-kuah-pedas', 'indomie-carbonara');

insert into public.menu_items (id, code, name, category, price, description, image_url, is_available, is_customer_visible, is_popular, is_bestseller, badge, option_groups)
values
('susu-murni', 'SHB-SS01', 'Susu Murni', 'Special Susu', 9000, 'Susu sapi murni segar, bisa disajikan dingin atau hangat.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDBgq-5HBNrgLoWQLg4duGUA4HefRaNRColEZFPNQaeyA3_iAMF_2P_XWkr7Qa1DvEX9WxAuxuegES2xzBZLwu6PCjpcFs0I0jEBNg6X1s5ArlgJn7zOAP5jvav3B3fYr4WvNB2DyzBGd9IAQuvmv7ZVOX3PvNs53JBMOtltnJDU3rqxL9dMje2PnQUGzKytr5dxcg3CsQu7qnhIgXLja0O-FLAx_cu4ytyDZk2Yt_RYYEwgVyTTINnZw', true, true, true, false, 'Rekomendasi', '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-coklat', 'SHB-SS02', 'Susu Coklat', 'Special Susu', 11000, 'Susu segar dengan cokelat premium yang creamy.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAWV_cwFYRMP5Af8m5_iSJANhmT8OPQso5inKdPA7hYzf9gFwckIeeACKRC3vxZCa0lMURk4R5rF2QYH_zTqW4opqwBzdhDRDqe4W1wquJ8c2vao7B2YH4DaRoBvDs9HpC-hrrDZlKCwRACSDZigUqnnWQZQPiNbYDDUxmZOpfaOnjSYd62geDHzzd5Bk_cKTglXwowI_fxQEHqn3sYAKZp3ITl48rTIV66Gf5n4aAAMWmcwGIBRUD6_A', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-kopi', 'SHB-SS03', 'Susu Kopi', 'Special Susu', 11000, 'Susu segar berpadu kopi yang manis dan harum.', '', true, true, true, false, 'Rekomendasi', '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-tape-hijau', 'SHB-SS04', 'Susu Tape Hijau', 'Special Susu', 11000, 'Susu segar dengan tape hijau yang manis asam segar.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-vanilla', 'SHB-SS05', 'Susu Vanilla', 'Special Susu', 11000, 'Susu segar rasa vanilla yang lembut.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-strawberry', 'SHB-SS06', 'Susu Strawberry', 'Special Susu', 11000, 'Susu segar dengan sirup strawberry yang manis.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuCMGS6Zk2HG3k7BxduCLjE2DZaw8M7Y5ZMDGf1mnXe1gUB-DKyIAp4R_vAJIc_eUOa8gpGLyNFJ-nbTZ6IiqkneA3Q_LH4pIjQZ24_Yqt86sOL8mmQH-BMV2c562i82ZeEUgiYhNoRhdwkYNba01fLHPbmTv8SEhJzNIRdfXPFJKgeecsAgB6YxAgYER8zHEAHFwe-CydgMEWvwqZMNhvSMEVv44WphdV3w4vbrgwaObjtERKtn4kk5ow', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-melon', 'SHB-SS07', 'Susu Melon', 'Special Susu', 11000, 'Susu segar rasa melon yang harum dan segar.', '', true, true, true, false, 'Rekomendasi', '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-mangga', 'SHB-SS08', 'Susu Mangga', 'Special Susu', 11000, 'Susu segar rasa mangga yang manis.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-durian', 'SHB-SS09', 'Susu Durian', 'Special Susu', 11000, 'Susu segar rasa durian yang kuat dan creamy.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-pandan', 'SHB-SS10', 'Susu Pandan', 'Special Susu', 11000, 'Susu segar dengan aroma pandan yang wangi.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-mocca', 'SHB-SS11', 'Susu Mocca', 'Special Susu', 11000, 'Susu segar rasa mocca kopi dan cokelat.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-hazelnut', 'SHB-SS12', 'Susu Hazelnut', 'Special Susu', 11000, 'Susu segar rasa hazelnut yang gurih.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-redvelvet', 'SHB-SS13', 'Susu Redvelvet', 'Special Susu', 11000, 'Susu segar rasa red velvet yang lembut.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-pisang', 'SHB-SS14', 'Susu Pisang', 'Special Susu', 11000, 'Susu segar rasa pisang yang manis.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-oreo', 'SHB-SS15', 'Susu Oreo', 'Special Susu', 11000, 'Susu segar dengan remahan Oreo renyah.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuCeHdtPjxCyV6KKBXZvYJMUNFTHWMDdAPgJ23XrxMoRQxsw4fiw3nzHreVS3ApO13mjugiyjCjp1F_rYbgRRpwmwdbDzjv4NUgsIOYsZleuli5WNmkRmic6u5Xrn6Im3Xym3P2XKaZNQPbu94nZbLe8-OKk1eU8n4fNP5FZGA6QHs9c_gdFvFw4myjP2hF5jeYjBNR51e1hBnll8K-OhjlIrsdi13HBXh3ENR6lhg7MoXepafvd9PdHuw', true, true, true, false, 'Rekomendasi', '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-greentea', 'SHB-SS16', 'Susu Greentea', 'Special Susu', 11000, 'Susu segar rasa green tea yang khas.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuCVEnG_fyJEx4zAWGIWJiaf4VJNWBFRaXcteZzthpjuHGCMkJNX50x5o4ykWle0xY-TcqDG_7Pu1hNe3uCFYMIIG5OCsVahE1OCrTFRlyoF-ZsVF8toKiLK157Kv7M7NX31AoLl182zDRvxSAFaTfp6ZXB0aNTV377SsqWBP7n1WACVmE16mfN0q_CkqEoLkhDgUqs32c0_U3tYxjUCElnm0hgrIWvJxMBeXtgz3x42eD6F1NWn7HsW3g', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-taro', 'SHB-SS17', 'Susu Taro', 'Special Susu', 11000, 'Susu segar rasa taro yang lembut.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDCs5nsAem6JRvB1KiDfpqUBKLXz7fStPWA7lCtLJaxT7pjmmaxyw5PpboixBmEn3ErvA1SxcVBgk5ZAT77J_Zvgg6dajvsAP7GYsBZhOBIaXBl8Q7vzUpK1US-PbSNRDeSM7VDiSI2PaWNwdzp9cnCzXZYHAQXKhCBSWlrXje2b69LhuP3zBnoHo9a-stdP1wpy4KlliH51gCM0hzUJnC_At1nNvc5dS-JYk2Qr5kASoUPtoKwrflgog', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-madu', 'SHB-SS18', 'Susu Madu', 'Special Susu', 11000, 'Susu segar dengan madu asli.', '', true, true, true, false, 'Rekomendasi', '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-madu-jahe', 'SHB-SS19', 'Susu Madu Jahe', 'Special Susu', 13000, 'Susu segar, madu, dan jahe yang menghangatkan.', '', true, true, true, false, 'Rekomendasi', '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-jahe-gepuk', 'SHB-SS20', 'Susu Jahe Gepuk', 'Special Susu', 11000, 'Susu segar dengan jahe gepuk khas Shi Boss.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAIPNvSAnWcmCeDfa0zk7LYCCHilvQkqvOyq2VOOA9Jls05ZreoIlHVJL63ECHObYVWdndefvbpuFergG5ZyIrobR5CLpUs1VAkaR--wvvR4L_V4domdvFmrQ95A_Wlu4zWwClnzXRKm_Y_WtjBD1_9RYtxl34zqKR_tbQEvLxak-9UMND0Je232iEiEAu8m0jWt8j0s-xVBDbsjPZVFSrCfkCqv_YKDAtKroPD07MfR8tOmqNwqPjTWA', true, true, true, false, 'Rekomendasi', '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('americano', 'SHB-ML01', 'Americano', 'Minuman Lainnya', 13000, 'Kopi americano hitam, disajikan es atau panas.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('americano-peach', 'SHB-ML02', 'Americano Peach', 'Minuman Lainnya', 15000, 'Americano dengan rasa peach yang segar.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('americano-honey-berry', 'SHB-ML03', 'Americano Honey Berry', 'Minuman Lainnya', 15000, 'Americano dengan madu dan berry.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('es-teler', 'SHB-ML04', 'Original Es Teler', 'Minuman Lainnya', 15000, 'Es teler susu segar dengan buah dan kelapa muda.', '', true, true, true, false, 'Rekomendasi', '[{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"roti-kapal","name":"Roti Kapal","price_delta":2000}]}]'::jsonb),
('susu-telur', 'SHB-VT01', 'Susu Telur', 'Varian Telur', 13000, 'Susu segar dengan telur ayam kampung.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('susu-telur-madu', 'SHB-VT02', 'Susu Telur Madu', 'Varian Telur', 15000, 'Susu telur madu, disajikan hangat.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('stm-jahe', 'SHB-VT03', 'STM Jahe', 'Varian Telur', 16000, 'Susu telur madu dengan jahe, disajikan hangat.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('stm-coklat', 'SHB-VT04', 'STM Coklat', 'Varian Telur', 16000, 'Susu telur madu dengan cokelat, disajikan hangat.', '', true, true, false, false, null, '[]'::jsonb),
('stm-kopi', 'SHB-VT05', 'STM Kopi', 'Varian Telur', 16000, 'Susu telur madu dengan kopi, disajikan hangat.', '', true, true, false, false, null, '[]'::jsonb),
('teh', 'SHB-ML05', 'Teh', 'Minuman Lainnya', 4000, 'Teh seduh segar, disajikan es atau panas.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBqTfUxxFr0MFsCywhM1QIjEcseDqisg7A7QPvHTHk8dPl5yjsWFvyrYQW-WNRLFxyfOjIMdtfmhtWyvgduSGO3VBPkqL97y_i8yvhFpAahMSQr8n_ANX0rpV2VJS7GTr4FhkGyfgecPWFQMBlmp26QMQn9vS-PEGOphL8ihJJyhrU5iQyoTWqSfXZO4eL22BeA5sCQWCVgpLzaT6MIYza81CpZypK1Hi7RPodbfSgcYs2KYi5SQgLdaQ', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('teh-kampul', 'SHB-ML06', 'Teh Kampul', 'Minuman Lainnya', 5000, 'Teh kampul khas Shi Boss.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('teh-tarik', 'SHB-ML07', 'Teh Tarik', 'Minuman Lainnya', 8000, 'Teh tarik susu yang creamy.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('teh-jahe', 'SHB-ML08', 'Teh Jahe', 'Minuman Lainnya', 7000, 'Teh dengan jahe yang menghangatkan.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('soda-gembira', 'SHB-ML09', 'Soda Gembira', 'Minuman Lainnya', 11000, 'Soda gembira dengan sirup dan susu kental.', '', true, true, false, false, null, '[]'::jsonb),
('jeruk', 'SHB-ML10', 'Jeruk', 'Minuman Lainnya', 4000, 'Perasan jeruk segar, disajikan es atau panas.', '', true, true, false, false, null, '[{"id":"suhu","name":"Suhu Penyajian","selection":"single","required":true,"options":[{"id":"es","name":"Es","price_delta":0},{"id":"panas","name":"Panas","price_delta":0}]}]'::jsonb),
('le-minerale', 'SHB-ML11', 'Le Minerale', 'Minuman Lainnya', 4000, 'Air mineral botol Le Minerale.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-murni', 'SHB-MS01', 'Milkshake Murni', 'Milkshake', 12000, 'Milkshake susu murni dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-coklat', 'SHB-MS02', 'Milkshake Coklat', 'Milkshake', 14000, 'Milkshake cokelat dalam gelas jumbo.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('milkshake-kopi', 'SHB-MS03', 'Milkshake Kopi', 'Milkshake', 14000, 'Milkshake kopi dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-vanilla', 'SHB-MS04', 'Milkshake Vanilla', 'Milkshake', 14000, 'Milkshake vanilla dalam gelas jumbo.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('milkshake-strawberry', 'SHB-MS05', 'Milkshake Strawberry', 'Milkshake', 14000, 'Milkshake strawberry dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-melon', 'SHB-MS06', 'Milkshake Melon', 'Milkshake', 14000, 'Milkshake melon dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-mangga', 'SHB-MS07', 'Milkshake Mangga', 'Milkshake', 14000, 'Milkshake mangga dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-durian', 'SHB-MS08', 'Milkshake Durian', 'Milkshake', 14000, 'Milkshake durian dalam gelas jumbo.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('milkshake-pandan', 'SHB-MS09', 'Milkshake Pandan', 'Milkshake', 14000, 'Milkshake pandan dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-mocca', 'SHB-MS10', 'Milkshake Mocca', 'Milkshake', 14000, 'Milkshake mocca dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-hazelnut', 'SHB-MS11', 'Milkshake Hazelnut', 'Milkshake', 14000, 'Milkshake hazelnut dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-redvelvet', 'SHB-MS12', 'Milkshake Redvelvet', 'Milkshake', 14000, 'Milkshake red velvet dalam gelas jumbo.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('milkshake-pisang', 'SHB-MS13', 'Milkshake Pisang', 'Milkshake', 14000, 'Milkshake pisang dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-oreo', 'SHB-MS14', 'Milkshake Oreo', 'Milkshake', 14000, 'Milkshake Oreo dalam gelas jumbo.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('milkshake-greentea', 'SHB-MS15', 'Milkshake Greentea', 'Milkshake', 14000, 'Milkshake green tea dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-taro', 'SHB-MS16', 'Milkshake Taro', 'Milkshake', 14000, 'Milkshake taro dalam gelas jumbo.', '', true, true, false, false, null, '[]'::jsonb),
('milkshake-regal', 'SHB-MS17', 'Milkshake Regal', 'Milkshake', 14000, 'Milkshake regal dalam gelas jumbo.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('creamy-jasuke', 'SHB-SN01', 'Creamy Jasuke', 'Snack', 11000, 'Jagung manis, susu, dan keju dalam saus creamy.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('sosis-ayam', 'SHB-SN02', 'Sosis Ayam', 'Snack', 10000, 'Sosis ayam goreng dengan saus.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuCAYV7keHpRK_duQ6XwLGgWTue77V_M-shvW1grB7yepm_TatBeIfdPsIYSPSVEEobn6RG0brHgzblj7kxejxMjI210pHQLnLiH7E01rr5pqt2tzHWMkqJpIqKjtUT7zHEiLbQsMFLUYN9eqxfpwfbZfaQOkuGIF203CCTQH0dNjuuqpm0DIQZRwgjHlIExXMYE9qNJntD6CA5eBRH4W98NN-zRjQSlSbIt7E_dFqDjcAXIZX-FLJZ74w', true, true, false, false, null, '[]'::jsonb),
('nugget', 'SHB-SN03', 'Nugget', 'Snack', 10000, 'Nugget ayam crispy.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDT-_cv8X9aa0IRmOr0-_jwv2y0lWjBQydPE1D0jIDVDK4Rj_TgT7_RWYrcDlIytgexTsfFuWAlgLu5lAo1XG5KATFJV4wWWZI9GWgeIeVJTMlRzQIz8wOkIar5p12axGPraRYoNM5mPJvGpuWM9mhRBpW2D0m8CdcV_ZkGvhbvBa_ZMF-fwb4QbREikEC9dXwS3doKd1kc05FNRfvk6zLx88qwqAwJiNH6SuBwgVmtnaNzKl_zjECtGQ', true, true, false, false, null, '[]'::jsonb),
('otak-otak', 'SHB-SN04', 'Otak-Otak', 'Snack', 10000, 'Otak-otak ikan goreng.', '', true, true, false, false, null, '[]'::jsonb),
('french-fries', 'SHB-SN05', 'French Fries', 'Snack', 10000, 'Kentang goreng renyah.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuCt1w78ADuHD9q93aSnnfRThpSdL4QlaVZk5d1-HZmP-lvQQ1DelP_shcpXYajl74Xn-2G_nvdCUejKiks72YKQ51YP17rWM29mrJTay4lqMgpzKhjHMEbObSdRMAPDTlOvclm3bAlHD4uMCtHk5K3ZvCg853kRtD8SYb6lsj2wHcb6hsGcTCtVIhdZ5UFeAh-QZ5SDGCArXT1i8mnkgqGTY-nRHXnpj2Wk7EGZntAUvUUbeBGs5t-CiQ', true, true, false, false, null, '[]'::jsonb),
('tempura', 'SHB-SN06', 'Tempura', 'Snack', 10000, 'Tempura crispy.', '', true, true, false, false, null, '[]'::jsonb),
('telur-gulung', 'SHB-SN07', 'Telur Gulung', 'Snack', 8000, 'Telur gulung dengan saus.', '', true, true, false, false, null, '[]'::jsonb),
('mendoan', 'SHB-SN08', 'Mendoan', 'Snack', 10000, 'Tempe mendoan goreng basah.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('pisang-goreng', 'SHB-SN09', 'Pisang Goreng', 'Snack', 10000, 'Pisang goreng crispy.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBsjHoIWyBJeOFZ4eZL-dVdPGCoFFElWhFYfL_-R5ephkjiwFFI5X5SE-nM1srzyeE8FxrsDMUwSaGCEo0WOxYD_4Ehqw7CBP-WgRh3k2n-E89FOoMkBwUfV7ff-fwnwJtiVduBNKYERtX3Faiy_XqIXQL34gQLkrMkKhoP7-CvUnJ1FhHzh9GL3dkyQtMk1D1T_KJFM7uSXxYnnm325pRBmoqyK3xkuCMZdH2GYJc6Kh7Jr2ZGxFUUpg', true, true, false, false, null, '[]'::jsonb),
('pisang-bakar', 'SHB-SN10', 'Pisang Bakar', 'Snack', 10000, 'Pisang bakar dengan topping.', '', true, true, false, false, null, '[]'::jsonb),
('singkong-goreng', 'SHB-SN11', 'Singkong Goreng', 'Snack', 12000, 'Singkong goreng empuk dan gurih.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('sempol', 'SHB-SN12', 'Sempol', 'Snack', 10000, 'Sempol ayam goreng.', '', true, true, false, false, null, '[]'::jsonb),
('dimsum-ayam', 'SHB-SN13', 'Dimsum Ayam', 'Snack', 10000, 'Dimsum ayam kukus.', '', true, true, false, false, null, '[]'::jsonb),
('pentol-kriwil', 'SHB-SN14', 'Pentol Kriwil', 'Snack', 10000, 'Pentol kriwil dengan bumbu.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('risol-smoke-beef', 'SHB-SN15', 'Risol Smoke Beef', 'Snack', 5000, 'Risol isi smoke beef, harga per pcs.', '', true, true, true, false, 'Rekomendasi', '[]'::jsonb),
('mix-platter', 'SHB-SN16', 'Mix Platter', 'Snack', 15000, 'Sosis, nugget, dan french fries dalam satu piring.', '', true, true, false, false, null, '[]'::jsonb),
('nasi-goreng-putih', 'SHB-FD01', 'Nasi Goreng Putih', 'Food', 12000, 'Nasi goreng putih spesial.', '', true, true, false, false, null, '[]'::jsonb),
('nasi-telur-nori', 'SHB-FD02', 'Nasi Telur Nori', 'Food', 12000, 'Nasi dengan telur dan nori.', '', true, true, false, false, null, '[]'::jsonb),
('nasi-telur-usus', 'SHB-FD03', 'Nasi Telur Usus', 'Food', 12000, 'Nasi dengan telur dan usus goreng.', '', true, true, false, false, null, '[]'::jsonb),
('nasi-teri-bawang', 'SHB-FD04', 'Nasi Teri Bawang', 'Food', 12000, 'Nasi dengan teri bawang.', '', true, true, false, false, null, '[]'::jsonb),
('roti-coklat', 'SHB-FD05', 'Roti Coklat', 'Food', 10000, 'Roti bakar atau kukus isi cokelat.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBJ7F3qe3xw-qguWvuJwjPM1q3CQ8OcGwr4B2a_LJqYa6pGy1tOx-VrIVH8xo7OkB2bUaNbtrk_IlM4ZrlsobI_E8bspLNGehPQ5sJUCs9J6x3ISawOZ6CgJpDeNQNcgUgOsOP0-wtWgSm7R2J2biehVO3XNpYEy99MlT4e005l1OF_ga7Rj4EHfIxMN4l666axDHGCM_UO-hsLf4SFudoPOpV2-I23ysDx-YGtuD8QLNH0d_Ron1UBNw', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-keju', 'SHB-FD06', 'Roti Keju', 'Food', 10000, 'Roti bakar atau kukus isi keju.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-madu', 'SHB-FD07', 'Roti Madu', 'Food', 10000, 'Roti bakar atau kukus isi madu.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-coklat-madu', 'SHB-FD08', 'Roti Coklat Madu', 'Food', 11000, 'Roti bakar atau kukus isi cokelat dan madu.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-coklat-keju', 'SHB-FD09', 'Roti Coklat Keju', 'Food', 12000, 'Roti bakar atau kukus isi cokelat dan keju.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuA6zlkY71LJ80sDtEtWbtq-i-TxwkMUpD9vnkT8zCZEJwzB7iwnCIliggQnJ5q93S1uNtpKrEr-L_5A9COD4K0lpkxRPGqoERCSl8GCF1HXOWgMfyYRx0WGgpWgZt2ZUktFTYNBbXNkCw-1OR__OU-o7lw1j_HzBnUKQYAsjAs-Wc-0sWz5EEerSB7Cb1C4g9ApQPtE3OgtmlIIg9repSkUx9U2jlOwfou_mwa4DHw3fUSHW0zVupbUFg', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-strawberry', 'SHB-FD10', 'Roti Strawberry', 'Food', 10000, 'Roti bakar atau kukus isi strawberry.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-blueberry', 'SHB-FD11', 'Roti Blueberry', 'Food', 10000, 'Roti bakar atau kukus isi blueberry.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-srikaya', 'SHB-FD12', 'Roti Srikaya', 'Food', 10000, 'Roti bakar atau kukus isi srikaya.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]}]'::jsonb),
('roti-smoke-beef-telur', 'SHB-FD13', 'Roti Smoke Beef / Telur', 'Food', 12000, 'Roti isi smoke beef atau telur.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"bakar","name":"Bakar","price_delta":0},{"id":"kukus","name":"Kukus","price_delta":0}]},{"id":"isi","name":"Isi Roti","selection":"single","required":true,"options":[{"id":"smoke-beef","name":"Smoke Beef","price_delta":0},{"id":"telur","name":"Telur","price_delta":0}]}]'::jsonb),
('milk-bath-kukus', 'SHB-FD14', 'Milk Bath Kukus', 'Food', 13000, 'Roti kukus dengan siraman susu.', '', true, true, false, false, null, '[]'::jsonb),
('indomie-rebus-goreng', 'SHB-FD15', 'Indomie Rebus / Goreng', 'Food', 7000, 'Indomie rebus atau goreng.', 'https://lh3.googleusercontent.com/aida-public/AB6AXuBKUMquMI0_4Rgr9DMpMm-9ZNlilPfahm5bgh-uiwT9zk3CTelPbXxIFA-Z6ybpZsXC-AhSqZ-InFJZn0zgj_LfT5jqblDirr8whPGTgpugLuE1CQfUYefm65DYoagx0q0SViJZHqc1LX9iJZ6JUb6GehfM5MPJ_0BxQ5xwVWfDvsmwQAn1_FTqOexVK_UE0a7b2Bp7J-54U8RrfybabyczvNP3bU9b9EG_SXIS_odsim891uscokhUhg', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"rebus","name":"Rebus","price_delta":0},{"id":"goreng","name":"Goreng","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"telur","name":"Telur","price_delta":4000},{"id":"kornet","name":"Kornet","price_delta":4000},{"id":"keju","name":"Keju","price_delta":2000}]}]'::jsonb),
('indomie-kuah-susu', 'SHB-FD16', 'Indomie Kuah Susu', 'Food', 10000, 'Indomie kuah susu yang creamy.', '', true, true, false, false, null, '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"rebus","name":"Rebus","price_delta":0},{"id":"goreng","name":"Goreng","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"telur","name":"Telur","price_delta":4000},{"id":"kornet","name":"Kornet","price_delta":4000},{"id":"keju","name":"Keju","price_delta":2000}]}]'::jsonb),
('indomie-kuah-pedas', 'SHB-FD17', 'Indomie Kuah Pedas', 'Food', 8000, 'Indomie kuah pedas.', '', true, true, true, false, 'Rekomendasi', '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"rebus","name":"Rebus","price_delta":0},{"id":"goreng","name":"Goreng","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"telur","name":"Telur","price_delta":4000},{"id":"kornet","name":"Kornet","price_delta":4000},{"id":"keju","name":"Keju","price_delta":2000}]}]'::jsonb),
('indomie-carbonara', 'SHB-FD18', 'Indomie Carbonara', 'Food', 13000, 'Indomie carbonara creamy.', '', true, true, true, false, 'Rekomendasi', '[{"id":"metode","name":"Penyajian","selection":"single","required":true,"options":[{"id":"rebus","name":"Rebus","price_delta":0},{"id":"goreng","name":"Goreng","price_delta":0}]},{"id":"tambahan","name":"Tambahan","selection":"multiple","required":false,"options":[{"id":"telur","name":"Telur","price_delta":4000},{"id":"kornet","name":"Kornet","price_delta":4000},{"id":"keju","name":"Keju","price_delta":2000}]}]'::jsonb)
on conflict (id) do update set
  code = excluded.code,
  name = excluded.name,
  category = excluded.category,
  price = excluded.price,
  description = excluded.description,
  image_url = excluded.image_url,
  is_available = excluded.is_available,
  is_customer_visible = excluded.is_customer_visible,
  is_popular = excluded.is_popular,
  is_bestseller = excluded.is_bestseller,
  badge = excluded.badge,
  option_groups = excluded.option_groups,
  updated_at = now();


