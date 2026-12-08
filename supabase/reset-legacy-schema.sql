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
