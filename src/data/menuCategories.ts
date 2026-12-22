/** Canonical customer-facing catalog categories, matching the database check constraint. */
export const SHIBOSS_CATEGORIES = [
  'Semua',
  'Special Susu',
  'Milkshake',
  'Minuman Lainnya',
  'Varian Telur',
  'Snack',
  'Food',
] as const;

export type ShibossCategory = Exclude<(typeof SHIBOSS_CATEGORIES)[number], 'Semua'>;

export interface MenuSectionMeta {
  category: ShibossCategory;
  title: string;
  /** Compact label for mobile chips and home tiles; `title` stays canonical. */
  shortLabel: string;
  description: string;
  icon: string;
  tone: 'blue' | 'red' | 'amber' | 'violet' | 'green';
  unit: string;
}

/** Single source for the customer menu tabs, home shortcuts and section headers. */
export const MENU_SECTIONS: MenuSectionMeta[] = [
  {
    category: 'Special Susu',
    title: 'Special Susu',
    shortLabel: 'Susu',
    description: 'Susu sapi segar dengan racikan rasa legendaris, tersedia es atau panas.',
    icon: 'local_drink',
    tone: 'blue',
    unit: 'varian',
  },
  {
    category: 'Milkshake',
    title: 'Milkshake',
    shortLabel: 'Milkshake',
    description: 'Milkshake kental dan creamy dengan topping favorit sepanjang masa.',
    icon: 'blender',
    tone: 'violet',
    unit: 'varian',
  },
  {
    category: 'Minuman Lainnya',
    title: 'Minuman Lainnya',
    shortLabel: 'Minuman',
    description: 'Kopi, teh, es teler, dan minuman segar pendamping santap santai.',
    icon: 'local_cafe',
    tone: 'green',
    unit: 'pilihan',
  },
  {
    category: 'Varian Telur',
    title: 'Varian Telur',
    shortLabel: 'Telur',
    description: 'Susu telur madu hangat dengan racikan jahe, kopi, atau coklat.',
    icon: 'egg',
    tone: 'amber',
    unit: 'pilihan',
  },
  {
    category: 'Snack',
    title: 'Snack & Camilan',
    shortLabel: 'Snack',
    description: 'Dimsum, gorengan, dan camilan hangat renyah pendamping susu.',
    icon: 'bakery_dining',
    tone: 'red',
    unit: 'menu',
  },
  {
    category: 'Food',
    title: 'Food',
    shortLabel: 'Makanan',
    description: 'Indomie racikan, nasi goreng, dan roti bakar hangat khas Shi Boss.',
    icon: 'dinner_dining',
    tone: 'blue',
    unit: 'menu',
  },
];

export const MENU_SECTION_BY_CATEGORY = Object.fromEntries(
  MENU_SECTIONS.map((section) => [section.category, section]),
) as Record<ShibossCategory, MenuSectionMeta>;

/**
 * One representative menu item per category for the home "Kategori Menu" cards.
 * Picking a curated item keeps every tile on-brand and clearly tied to its
 * category; an admin-uploaded `image_url` on that item still wins at runtime.
 */
export const MENU_CATEGORY_COVERS: Record<ShibossCategory, string> = {
  'Special Susu': 'susu-murni',
  Milkshake: 'milkshake-oreo',
  'Minuman Lainnya': 'jeruk',
  'Varian Telur': 'stm-jahe',
  Snack: 'mix-platter',
  Food: 'nasi-telur-nori',
};
