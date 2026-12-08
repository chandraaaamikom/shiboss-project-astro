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

create policy "public can read active tables" on public.dining_tables
  for select to anon, authenticated using (is_active);
create policy "admins can read all tables" on public.dining_tables
  for select to authenticated using (public.is_admin());
create policy "admins can insert tables" on public.dining_tables
  for insert to authenticated with check (public.is_admin());
create policy "admins can update tables" on public.dining_tables
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins can delete tables" on public.dining_tables
  for delete to authenticated using (public.is_admin());

revoke all on public.dining_tables from anon, authenticated;
grant select on public.dining_tables to anon;
grant select, insert, update, delete on public.dining_tables to authenticated;
