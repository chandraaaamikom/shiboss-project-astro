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
create policy "public can read menu images" on storage.objects
  for select using (bucket_id = 'menu-images');

drop policy if exists "admins can upload menu images" on storage.objects;
create policy "admins can upload menu images" on storage.objects
  for insert to authenticated with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "admins can update menu images" on storage.objects;
create policy "admins can update menu images" on storage.objects
  for update to authenticated
  using (bucket_id = 'menu-images' and public.is_admin())
  with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "admins can delete menu images" on storage.objects;
create policy "admins can delete menu images" on storage.objects
  for delete to authenticated using (bucket_id = 'menu-images' and public.is_admin());
