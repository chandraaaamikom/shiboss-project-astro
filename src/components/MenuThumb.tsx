import React from 'react';
import type { ShibossCategory } from '../data/menuCategories';

type ThumbStyle = { icon: string; ink: string; surface: string; edge: string };

const CATEGORY_STYLE: Record<ShibossCategory, ThumbStyle> = {
  'Special Susu': { icon: 'local_drink', ink: '#003d9b', surface: '#eef2ff', edge: '#dbe3ff' },
  Milkshake: { icon: 'blender', ink: '#5b2a86', surface: '#f6eeff', edge: '#e6d5ff' },
  'Minuman Lainnya': { icon: 'local_cafe', ink: '#00695c', surface: '#e8f7f4', edge: '#c8ebe4' },
  'Varian Telur': { icon: 'egg', ink: '#8a5300', surface: '#fff6e5', edge: '#ffe3b0' },
  Snack: { icon: 'bakery_dining', ink: '#bb0016', surface: '#fff2ee', edge: '#ffdcd3' },
  Food: { icon: 'dinner_dining', ink: '#003d9b', surface: '#eef2ff', edge: '#dbe3ff' },
};

/** "Susu Murni" -> "SM", "Es Teh" -> "ET", "Milkshake" -> "MI". */
function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'SB';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

interface MenuThumbProps {
  name: string;
  category: ShibossCategory;
  image?: string;
  /** Sizing, radius, and aspect ratio classes, e.g. "aspect-[4/3] rounded-xl". */
  className?: string;
}

/**
 * Menu image with a deliberate fallback. Most items have no photo yet, so instead
 * of a broken/grey box the card shows a branded tile built from the item category
 * and its monogram. The tile is decorative; the item name is always visible next
 * to it, so it is hidden from screen readers.
 */
export const MenuThumb: React.FC<MenuThumbProps> = ({ name, category, image, className = '' }) => {
  const src = image?.trim();

  if (src) {
    return (
      <div className={`relative overflow-hidden bg-[#f3f2ff] ${className}`}>
        <img
          src={src}
          alt={name}
          width={800}
          height={800}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const style = CATEGORY_STYLE[category] ?? CATEGORY_STYLE['Special Susu'];

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${style.surface} 0%, #ffffff 75%)`,
        boxShadow: `inset 0 0 0 1px ${style.edge}`,
      }}
    >
      <span
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(${style.ink}1f 1px, transparent 1px)`,
          backgroundSize: '14px 14px',
        }}
      />
      <span
        className="absolute -bottom-4 -right-2 select-none text-[80px] font-extrabold leading-none tracking-tight"
        style={{ color: `${style.ink}14` }}
      >
        {monogram(name)}
      </span>
      <span className="absolute inset-0 flex items-center justify-center">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 shadow-sm"
          style={{ color: style.ink }}
        >
          <span className="material-symbols-outlined text-[24px]">{style.icon}</span>
        </span>
      </span>
    </div>
  );
};
