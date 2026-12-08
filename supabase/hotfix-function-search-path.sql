-- Hotfix: pgcrypto on Supabase lives in the extensions schema, but these
-- functions were created with search_path = public, so calls to digest()
-- failed with: function digest(text, unknown) does not exist (SQLSTATE 42883).
--
-- Run this once in the Supabase SQL Editor on a project provisioned with the
-- older migrations. Every statement is CREATE OR REPLACE, so it is safe to
-- re-run; grants on the functions are preserved.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;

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
