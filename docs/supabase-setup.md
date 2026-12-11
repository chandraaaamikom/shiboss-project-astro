# Supabase setup and first admin

## Local environment

Copy `.env.example` to `.env.local` and set the Supabase project URL and **publishable** key from Project Settings → API. Both variables are public browser configuration; Row Level Security is the security boundary. Never put a service-role key in this app or its deployment environment.

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

Restart the dev server after changing environment values. Admin sign-in fails closed until these values are present.

## Apply schema and menu seed

Apply the migrations in order using the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:

1. `supabase/migrations/202611120001_initial_ordering.sql` — tables, RLS, storage bucket, order/payment RPCs.
2. `supabase/migrations/202612060001_menu_catalog_v2.sql` — new category list, `option_groups` column, and the v2 `create_dine_in_order` RPC that validates and prices per-item options server-side.
3. `supabase/migrations/202612060002_menu_images.sql` — public `menu-images` storage bucket with public read and admin-only writes.
4. `supabase/migrations/202612060003_dining_tables.sql` — `dining_tables` availability table for the dine-in table picker, seeded with Meja #01–#15.

Then run `supabase/seed.sql` once in the SQL Editor. It replaces the published catalog with the current PDF menu (87 items) and uses `ON CONFLICT (id) DO UPDATE`, so re-running it refreshes names, prices, visibility, and option groups while keeping photos uploaded through the admin editor.

> The first migration is re-runnable (policies are dropped before creation), but its `create_dine_in_order` is the legacy v1 version. If you re-run it on a v2 database, re-run `202612060001_menu_catalog_v2.sql` afterwards, otherwise per-item option prices stop being validated server-side.

> The seed deletes every `menu_items` row whose ID is not in the list. It is a full catalog sync: re-running it after adding items through the admin UI removes those custom items. Order history stays intact because `order_items.menu_item_id` is `on delete set null` and item names/prices are snapshotted.

The initial migration creates RLS-protected tables and a `create_dine_in_order` RPC. The v2 migration replaces that RPC so option prices (Roti Kapal, Indomie add-ons) are looked up from `menu_items.option_groups` instead of trusted from the browser. Anonymous customers can read only available, customer-visible menu rows and submit orders through the RPC; they cannot read private orders or write menu/payment state. Authorized staff are represented by `admin_users` rows.

## Verify the live database

With `.env.local` filled in, run:

```bash
node scripts/audit-live-db.cjs
```

It checks the 87-item catalog, per-category counts, visibility/availability, that the seed no longer hotlinks photos, the Roti Kapal +2.000 rule, the STM warm-only items, Milkshake Regal's price, legacy items, the 15 active tables, and that order RPCs reject invalid requests. It prints `ANOMALIES: 0` when everything matches the menu spec.

## Menu catalog and customization

- Categories stored in the database are exactly the customer categories: `Special Susu`, `Milkshake`, `Minuman Lainnya`, `Varian Telur`, `Snack`, `Food`. The customer UI renders one tab and one section per category (no collapsing), driven by `src/data/menuCategories.ts`.
- Customer search matches menu names only, so searching "susu" never returns items that merely mention susu in the description.
- Each row may carry `option_groups`, an array of `{ id, name, selection: 'single' | 'multiple', required, options: [{ id, name, price_delta }] }`.
- The customer app renders only the groups stored on the item. Items with no `option_groups` are added to the cart directly, without the customization modal.
- Supported option groups in the current menu: `suhu` (Es/Panas), `metode` (Bakar/Kukus, Rebus/Goreng), `isi` (Smoke Beef/Telur), and paid `tambahan` (Roti Kapal +2.000, Indomie Telur/Kornet +4.000, Keju +2.000).
- To change options, edit `option_groups` for that item (SQL Editor or the seed) and rebuild nothing — the app reads them at runtime.

## Menu photos

Admins upload photos from **Admin → Menu → Edit/Tambah Menu**. The browser uploads the file to the public `menu-images` bucket and stores the returned public URL in `menu_items.image_url`. Accepted formats: JPG, PNG, WEBP, max 5 MB. A manual URL can still be pasted instead. Items without a photo fall back to a branded tile built from the item category and monogram (`src/components/MenuThumb.tsx`). `supabase/seed.sql` deliberately ships without photo URLs, so the admin uploads real product photos after seeding.

## Table availability

The customer never types a table number: checkout shows a dropdown built from the rows in `public.dining_tables` where `is_active = true` (see `src/lib/tableRepository.ts`). Anonymous visitors can read active rows only.

```sql
-- Take a table out of the picker (e.g. broken or reserved).
update public.dining_tables set is_active = false, updated_at = now() where code = 'meja-12';

-- Put it back.
update public.dining_tables set is_active = true, updated_at = now() where code = 'meja-12';

-- Add a new table. The trailing number in `code` becomes orders.table_number.
insert into public.dining_tables (code, label) values ('meja-16', 'Meja #16');
```

`orders.table_number` stores the two-digit number derived from `code` (`meja-08` → `08`), so keep the digits at the end of `code`.

QR codes at each table can open `/menu?table=8` (or `?table=08`). The customer app normalizes the value, keeps it in session storage, and clears it if the table is not active in `dining_tables`. Without the query parameter the customer still picks a table at checkout.

## Provision the first admin

1. In Supabase Dashboard → Authentication → Users, create or invite the intended admin email. Set the password directly there; do not commit it or place it in `.env.local`.
2. Copy that user's UUID from the Auth user list.
3. Run this SQL as the project owner in the SQL Editor, replacing the UUID and selecting the least-privileged applicable role:

   ```sql
   insert into public.admin_users (user_id, role)
   values ('<auth-user-uuid>', 'Kasir Utama');
   ```

4. Add the deployed site's origin and `/admin/login` to Supabase Auth's allowed redirect URLs. For local development, allow `http://localhost:3000/**`.
5. Set the same two public environment variables in the hosting platform, rebuild, and verify `/admin` redirects signed-out users to `/admin/login`.

The original password shared in chat is not stored in this repository. Rotate it before use if it remains the active password.

## Current implementation boundary

Admin authentication, customer/admin menu reads, menu CRUD/availability, per-item customization, customer order creation/status lookup, private proof upload, and admin order/payment queries and status RPCs are wired to Supabase. Cash stays unpaid until an authorized cashier explicitly confirms receipt. Dashboard activity history/notifications are not persisted yet. QR checkout shows the official merchant QRIS from `public/assets/qris-shiboss.jpg` (exported as `QRIS_QR_URL` in `src/lib/brand.ts`) while payment verification stays manual: the customer uploads a transfer proof and the cashier confirms it in **Admin → Verifikasi QRIS**.
