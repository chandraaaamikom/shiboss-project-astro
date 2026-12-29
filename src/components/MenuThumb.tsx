import React from 'react';
import type { ShibossCategory } from '../data/menuCategories';

type ThumbStyle = { icon: string; ink: string; surface: string; edge: string };

const CATEGORY_STYLE: Record<ShibossCategory, ThumbStyle> = {
  'Special Susu': { icon: 'local_drink', ink: '#003d9b', surface: '#eef3ff', edge: '#dce5f8' },
  Milkshake: { icon: 'blender', ink: '#5b2a86', surface: '#f5effc', edge: '#e5d8f5' },
  'Minuman Lainnya': { icon: 'local_cafe', ink: '#00695c', surface: '#ebf6f3', edge: '#cfe8e1' },
  'Varian Telur': { icon: 'egg', ink: '#8a5300', surface: '#fdf5e6', edge: '#f2e0be' },
  Snack: { icon: 'bakery_dining', ink: '#bb0016', surface: '#fdf1f0', edge: '#f4d9d6' },
  Food: { icon: 'dinner_dining', ink: '#003d9b', surface: '#eef3ff', edge: '#dce5f8' },
};

interface MenuThumbProps {
  name: string;
  category: ShibossCategory;
  image?: string;
  /** Sizing, radius, and aspect ratio classes, e.g. "aspect-[4/3] rounded-xl". */
  className?: string;
}

/**
 * Menu image with a quiet fallback tile using the item category color and icon.
 * Decorative when no photo is available; the item name is always rendered nearby.
 */
export const MenuThumb: React.FC<MenuThumbProps> = ({ name, category, image, className = '' }) => {
  const src = image?.trim();

  if (src) {
    return (
      <div className={`relative overflow-hidden bg-app-surface ${className}`}>
        <img
          src={src}
          alt={name}
          width={800}
          height={800}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const style = CATEGORY_STYLE[category] ?? CATEGORY_STYLE['Special Susu'];

  return (
    <div
      aria-hidden="true"
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{
        backgroundColor: style.surface,
        boxShadow: `inset 0 0 0 1px ${style.edge}`,
        color: style.ink,
      }}
    >
      <span className="material-symbols-outlined text-[24px] opacity-85">{style.icon}</span>
    </div>
  );
};
