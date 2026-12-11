import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const migrationPath = new URL('../supabase/migrations/202611120001_initial_ordering.sql', import.meta.url);
const migration = () => readFile(migrationPath, 'utf8');
const catalogMigrationPath = new URL('../supabase/migrations/202612060001_menu_catalog_v2.sql', import.meta.url);
const catalogMigration = () => readFile(catalogMigrationPath, 'utf8');
const seedPath = new URL('../supabase/seed.sql', import.meta.url);
const seed = () => readFile(seedPath, 'utf8');
const imagesMigrationPath = new URL('../supabase/migrations/202612060002_menu_images.sql', import.meta.url);
const imagesMigration = () => readFile(imagesMigrationPath, 'utf8');

test('migration creates constrained core tables and immutable order snapshots', async () => {
  const sql = await migration();
  for (const table of ['admin_users', 'menu_items', 'orders', 'order_items', 'payments']) {
    assert.match(sql, new RegExp(`create table if not exists public\\.${table}\\b`, 'i'), `${table} table`);
  }
  for (const column of ['is_customer_visible', 'item_name', 'unit_price', 'verified_by', 'verified_at']) {
    assert.match(sql, new RegExp(`\\b${column}\\b`, 'i'), `${column} column`);
  }
  assert.match(sql, /check\s*\(\s*price\s*>\s*0/i);
});

test('RLS separates public catalog reads from private orders and admin writes', async () => {
  const sql = await migration();
  for (const table of ['admin_users', 'menu_items', 'orders', 'order_items', 'payments']) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, 'i'), `${table} RLS`);
  }
  assert.match(sql, /is_customer_visible\s+and\s+is_available/i);
  assert.match(sql, /is_admin\(\)/i);
  assert.match(sql, /create policy[^;]+on public\.orders[^;]+using\s*\(\s*public\.is_admin\(\)\s*\)/is);
  assert.match(sql, /revoke\s+all\s+on\s+public\.admin_users,\s*public\.menu_items,\s*public\.orders,\s*public\.order_items,\s*public\.payments\s+from\s+anon/i);
});

test('anonymous order RPC derives prices and snapshots catalog data server-side', async () => {
  const sql = await migration();
  assert.match(sql, /function public\.create_dine_in_order\s*\(/i);
  assert.match(sql, /security definer[\s\S]*set search_path\s*=\s*public/i);
  assert.match(sql, /select \* into v_menu from public\.menu_items[\s\S]*is_available and is_customer_visible/i);
  assert.match(sql, /v_menu\.price/i);
  assert.match(sql, /insert into public\.order_items[\s\S]*item_name[\s\S]*unit_price/i);
  assert.match(sql, /grant execute on function public\.create_dine_in_order/i);
});

test('transfer proofs use a private storage bucket with admin-only reads', async () => {
  const sql = await migration();
  assert.match(sql, /insert into storage\.buckets[\s\S]*'transfer-proofs'[\s\S]*false/i);
  assert.match(sql, /create policy[^;]+on storage\.objects[^;]+public\.is_admin\(\)/is);
});

test('customer order reads and proof submissions require the per-order access token', async () => {
  const sql = await migration();
  assert.match(sql, /customer_access_token_hash\s+text\s+not null/i);
  assert.match(sql, /function public\.get_customer_order\(p_order_id uuid, p_customer_access_token text\)/i);
  assert.match(sql, /function public\.submit_transfer_proof\(p_order_id uuid, p_customer_access_token text, p_object_path text\)/i);
  assert.match(sql, /v_existing\.customer_access_token_hash\s*<>\s*encode\(digest\(p_customer_access_token, 'sha256'\), 'hex'\)/i);
});

test('admin payment and order status updates are allowlist-checked security-definer RPCs', async () => {
  const sql = await migration();
  assert.match(sql, /function public\.admin_set_order_status[\s\S]*if not public\.is_admin\(\)/i);
  assert.match(sql, /function public\.admin_update_qris[\s\S]*if not public\.is_admin\(\)/i);
  assert.match(sql, /grant execute on function public\.admin_update_qris[\s\S]*to authenticated/i);
});

test('cash orders remain unpaid until an authorized cashier confirms receipt', async () => {
  const sql = await migration();
  assert.match(sql, /'menunggu_tunai'/i);
  assert.match(sql, /function public\.admin_mark_cash_paid[\s\S]*if not public\.is_admin\(\)/i);
  assert.match(sql, /p_payment_method\s*=\s*'cash'[\s\S]*'menunggu_tunai'/i);
});

test('catalog v2 migration adds per-item option groups and enforces the new category list', async () => {
  const sql = await catalogMigration();
  assert.match(sql, /add column if not exists option_groups jsonb not null default '\[\]'::jsonb/i);
  for (const category of ['Special Susu', 'Milkshake', 'Minuman Lainnya', 'Varian Telur', 'Snack', 'Food']) {
    assert.match(sql, new RegExp(`'${category}'`), `${category} category`);
  }
  assert.doesNotMatch(sql, /'Tambahan'/);
});

test('catalog v2 recomputes option prices from the database instead of trusting the client', async () => {
  const sql = await catalogMigration();
  assert.match(sql, /v_unit_price\s*:=\s*v_menu\.price/i);
  assert.match(sql, /v_option_extra\s*:=\s*coalesce\(\(v_option->>'price_delta'\)::integer,\s*0\)/i);
  assert.match(sql, /v_unit_price\s*:=\s*v_unit_price\s*\+\s*v_option_extra/i);
  assert.match(sql, /v_group->>'selection' = 'single' and v_group_count > 1/i);
  assert.match(sql, /coalesce\(\(v_group->>'required'\)::boolean, false\)/i);
  assert.doesNotMatch(sql, /v_toppings/i);
  assert.doesNotMatch(sql, /toppings/i);
});

test('catalog seed replaces the published catalog with the PDF menu and prices', async () => {
  const sql = await seed();
  assert.equal((sql.match(/^\(/gm) ?? []).length, 87, '87 menu rows');
  assert.match(sql, /on conflict \(id\) do update set/i);
  assert.match(sql, /option_groups/i);
  assert.match(sql, /'susu-murni', 'SHB-SS01', 'Susu Murni', 'Special Susu', 9000/i);
  assert.match(sql, /'milkshake-regal', 'SHB-MS17', 'Milkshake Regal', 'Milkshake', 14000/i);
  assert.match(sql, /'indomie-rebus-goreng', 'SHB-FD15', 'Indomie Rebus \/ Goreng', 'Food', 7000/i);
  assert.match(sql, /"id":"roti-kapal","name":"Roti Kapal","price_delta":2000/i);
  assert.match(sql, /"id":"telur","name":"Telur","price_delta":4000/i);
  assert.doesNotMatch(sql, /Cincau|Jelly|Chicken Katsu|Rice Bowl/i);
});

test('re-running the seed keeps photos uploaded through the admin menu editor', async () => {
  const sql = await seed();
  assert.match(
    sql,
    /image_url\s*=\s*coalesce\(nullif\(public\.menu_items\.image_url,\s*''\),\s*excluded\.image_url\)/i,
    'seed must not overwrite an existing image_url with an empty value',
  );
});

test('menu image migration creates a public admin-uploaded bucket', async () => {
  const sql = await imagesMigration();
  assert.match(sql, /insert into storage\.buckets[\s\S]*'menu-images'[\s\S]*true/i);
  assert.match(sql, /for select using \(bucket_id = 'menu-images'\)/i);
  assert.match(sql, /for insert to authenticated with check \(bucket_id = 'menu-images' and public\.is_admin\(\)\)/i);
  assert.match(sql, /for delete to authenticated using \(bucket_id = 'menu-images' and public\.is_admin\(\)\)/i);
});
