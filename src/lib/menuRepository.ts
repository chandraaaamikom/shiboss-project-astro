import type { SupabaseClient } from '@supabase/supabase-js';
import type { ShibossCategory, AdminMenuItem } from '../types/admin';
import type { MenuItem, MenuOptionGroup } from '../types';
import { menuPhotoFor } from '../data/menuPhotos';

export interface MenuOptionRow {
  id: string;
  name: string;
  price_delta: number;
}

export interface MenuOptionGroupRow {
  id: string;
  name: string;
  selection: 'single' | 'multiple';
  required: boolean;
  options: MenuOptionRow[];
}

export interface MenuRow {
  id: string;
  code: string;
  name: string;
  category: ShibossCategory;
  price: number;
  description: string;
  image_url: string;
  is_available: boolean;
  is_customer_visible: boolean;
  is_popular: boolean;
  is_bestseller: boolean;
  badge: string | null;
  option_groups?: MenuOptionGroupRow[] | null;
  updated_at: string;
}

export function mapOptionGroups(rows: MenuOptionGroupRow[] | null | undefined): MenuOptionGroup[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((group) => group && typeof group.id === 'string' && Array.isArray(group.options))
    .map((group) => ({
      id: group.id,
      name: group.name,
      selection: group.selection === 'multiple' ? 'multiple' : 'single',
      required: Boolean(group.required),
      options: group.options
        .filter((option) => option && typeof option.id === 'string')
        .map((option) => ({
          id: option.id,
          name: option.name,
          priceDelta: Number(option.price_delta) || 0,
        })),
    }));
}

export function toOptionGroupRows(groups: MenuOptionGroup[] | undefined): MenuOptionGroupRow[] {
  return (groups ?? []).map((group) => ({
    id: group.id,
    name: group.name,
    selection: group.selection,
    required: group.required,
    options: group.options.map((option) => ({
      id: option.id,
      name: option.name,
      price_delta: option.priceDelta,
    })),
  }));
}

export function mapAdminMenuItem(row: MenuRow): AdminMenuItem {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    price: row.price,
    description: row.description,
    image: row.image_url?.trim() || menuPhotoFor(row.id) || '',
    isAvailable: row.is_available,
    isCustomerVisible: row.is_customer_visible,
    isPopular: row.is_popular,
    isBestseller: row.is_bestseller,
    badge: row.badge ?? undefined,
    optionGroups: mapOptionGroups(row.option_groups),
    updatedAt: row.updated_at,
  };
}

export function mapCustomerMenuItem(row: MenuRow): MenuItem {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: row.price,
    description: row.description,
    image: row.image_url?.trim() || menuPhotoFor(row.id) || '',
    badge: row.badge ?? undefined,
    isPopular: row.is_popular,
    isBestseller: row.is_bestseller,
    optionGroups: mapOptionGroups(row.option_groups),
  };
}

export async function loadCustomerMenu(client: SupabaseClient): Promise<MenuItem[]> {
  const { data, error } = await client.from('menu_items')
    .select('*')
    .eq('is_customer_visible', true)
    .eq('is_available', true)
    .order('name');
  if (error) throw error;
  return (data ?? []).map((row) => mapCustomerMenuItem(row as MenuRow));
}

export async function loadAdminMenu(client: SupabaseClient): Promise<AdminMenuItem[]> {
  const { data, error } = await client.from('menu_items').select('*').order('category').order('name');
  if (error) throw error;
  return (data ?? []).map((row) => mapAdminMenuItem(row as MenuRow));
}

export async function upsertMenuItem(client: SupabaseClient, item: AdminMenuItem): Promise<void> {
  const { error } = await client.from('menu_items').upsert({
    id: item.id,
    code: item.code,
    name: item.name,
    category: item.category,
    price: item.price,
    description: item.description,
    image_url: item.image,
    is_available: item.isAvailable,
    is_customer_visible: item.isCustomerVisible ?? false,
    is_popular: Boolean(item.isPopular),
    is_bestseller: Boolean(item.isBestseller),
    badge: item.badge ?? null,
    option_groups: toOptionGroupRows(item.optionGroups),
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
}

export async function removeMenuItem(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from('menu_items').delete().eq('id', id);
  if (error) throw error;
}

export async function setMenuAvailability(client: SupabaseClient, id: string, isAvailable: boolean): Promise<void> {
  const { error } = await client.from('menu_items').update({ is_available: isAvailable, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export const MENU_IMAGE_BUCKET = 'menu-images';
export const MENU_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const MENU_IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MENU_IMAGE_TARGET_SIZE = 800;
const MENU_IMAGE_QUALITY = 0.8;

/**
 * Phone photos are routinely 3-8 MB, while a menu card only needs ~30 KB. Uploads
 * are cropped to a centred 800x800 square and re-encoded as WebP in the browser so
 * the bucket never fills up with files the menu cannot use. Anything that cannot be
 * decoded (or would not get smaller) is uploaded untouched.
 */
export async function compressMenuImage(file: File): Promise<File> {
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = MENU_IMAGE_TARGET_SIZE;
    canvas.height = MENU_IMAGE_TARGET_SIZE;
    const context = canvas.getContext('2d');
    if (!context) {
      bitmap.close?.();
      return file;
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      MENU_IMAGE_TARGET_SIZE,
      MENU_IMAGE_TARGET_SIZE,
    );
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', MENU_IMAGE_QUALITY));
    if (!blob || blob.size === 0 || blob.size >= file.size) return file;
    const base = file.name.replace(/\.[^.]+$/, '') || 'menu';
    return new File([blob], `${base}.webp`, { type: 'image/webp', lastModified: Date.now() });
  } catch {
    return file;
  }
}

export async function uploadMenuImage(client: SupabaseClient, file: File): Promise<string> {
  const originalExtension = MENU_IMAGE_EXTENSIONS[file.type];
  if (!originalExtension) throw new Error('Format foto harus JPG, PNG, atau WEBP.');
  if (file.size > MENU_IMAGE_MAX_BYTES) throw new Error('Ukuran foto maksimal 5 MB.');
  const upload = await compressMenuImage(file);
  const extension = MENU_IMAGE_EXTENSIONS[upload.type] ?? originalExtension;
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await client.storage.from(MENU_IMAGE_BUCKET).upload(path, upload, {
    contentType: upload.type,
    cacheControl: '31536000',
    upsert: false,
  });
  if (error) throw error;
  return client.storage.from(MENU_IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
