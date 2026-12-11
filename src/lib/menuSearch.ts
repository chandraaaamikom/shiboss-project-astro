import type { MenuItem } from '../types';

/**
 * Customer search matches menu names only. Descriptions often mention other
 * drinks/food ("Es teler susu segar..."), which used to flood results for a
 * query like "susu" with items whose name has nothing to do with the keyword.
 */
export function filterMenuBySearch(items: MenuItem[], query: string): MenuItem[] {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return items;
  return items.filter((item) => item.name.toLowerCase().includes(keyword));
}
