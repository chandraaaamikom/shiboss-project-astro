import React, { useMemo, useState } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { MenuThumb } from '../components/MenuThumb';
import { MenuCategory, MenuItem } from '../types';
import { MENU_SECTIONS, MENU_SECTION_BY_CATEGORY } from '../data/menuCategories';
import { filterMenuBySearch } from '../lib/menuSearch';

type SortKey = 'populer' | 'termurah' | 'termahal';

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'populer', label: 'Terpopuler' },
  { key: 'termurah', label: 'Termurah' },
  { key: 'termahal', label: 'Termahal' },
];

const TONE_CLASSES = {
  blue: 'bg-[#e8efff] text-[#003d9b]',
  red: 'bg-[#ffe9e6] text-[#bb0016]',
  amber: 'bg-[#fff2d6] text-[#8a5300]',
  violet: 'bg-[#f2e9ff] text-[#5b2a86]',
  green: 'bg-[#e1f6f0] text-[#00695c]',
} as const;

export const MenuView: React.FC = () => {
  const {
    cartItems,
    addToCart,
    updateCartQuantity,
    setCustomizeModalItem,
    searchQuery,
    setSearchQuery,
    menuItems,
    menuLoadStatus,
    menuCategory,
    setMenuCategory,
  } = useOrder();

  const activeCategory: MenuCategory = menuCategory;
  const [sortBy, setSortBy] = useState<SortKey>('populer');

  // Always work on a copy: filterMenuBySearch returns the same array when the
  // query is empty and sorting must never mutate the catalog order.
  const filteredItems = useMemo(() => {
    const result = [...filterMenuBySearch(menuItems, searchQuery)];

    if (activeCategory !== 'all') {
      return result.filter((item) => item.category === activeCategory);
    }

    if (sortBy === 'termurah') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'termahal') {
      result.sort((a, b) => b.price - a.price);
    } else {
      result.sort((a, b) => Number(Boolean(b.isPopular)) - Number(Boolean(a.isPopular)));
    }

    return result;
  }, [menuItems, searchQuery, activeCategory, sortBy]);

  // Group items by category when "all" is active; sections follow the catalog order.
  const groupedSections = useMemo(
    () =>
      MENU_SECTIONS.map((section) => ({
        ...section,
        items: filteredItems.filter((item) => item.category === section.category),
      })).filter((section) => section.items.length > 0),
    [filteredItems],
  );

  const sortedFlatItems = useMemo(() => {
    const result = [...filteredItems];
    if (sortBy === 'termurah') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'termahal') {
      result.sort((a, b) => b.price - a.price);
    } else {
      result.sort((a, b) => Number(Boolean(b.isPopular)) - Number(Boolean(a.isPopular)));
    }
    return result;
  }, [filteredItems, sortBy]);

  const getItemCartQuantity = (itemId: string) =>
    cartItems.filter((ci) => ci.item.id === itemId).reduce((acc, curr) => acc + curr.quantity, 0);

  const getFirstCartItemId = (itemId: string) =>
    cartItems.find((ci) => ci.item.id === itemId)?.cartItemId;

  const handleSelectCategory = (category: MenuCategory) => {
    setMenuCategory(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setMenuCategory('all');
  };

  const handleRowTap = (item: MenuItem) => {
    if ((item.optionGroups?.length ?? 0) > 0) {
      setCustomizeModalItem(item);
    } else {
      addToCart(item, 1);
    }
  };

  const renderRow = (item: MenuItem) => {
    const qtyInCart = getItemCartQuantity(item.id);
    const cartItemId = getFirstCartItemId(item.id);
    const hasOptions = (item.optionGroups?.length ?? 0) > 0;

    return (
      <article
        key={item.id}
        className="group flex items-start gap-3 rounded-2xl border border-[#e6ecfa] bg-white p-2.5 shadow-[0_2px_10px_rgba(7,23,71,0.035)] transition-colors hover:border-[#c9d8fb]"
      >
        <button
          type="button"
          onClick={() => handleRowTap(item)}
          aria-label={`Lihat ${item.name}`}
          className="shrink-0 cursor-pointer overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
        >
          <MenuThumb
            name={item.name}
            category={item.category}
            image={item.image}
            className="h-[76px] w-[76px] rounded-xl"
          />
        </button>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="min-w-0">
            {item.badge && (
              <span className="mb-1 inline-flex items-center rounded-full bg-[#fff0ee] px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wide text-[#bb0016]">
                {item.badge}
              </span>
            )}
            <button
              type="button"
              onClick={() => handleRowTap(item)}
              className="block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] rounded"
            >
              <h3 className="line-clamp-1 text-[13.5px] font-bold leading-snug text-[#071747] transition-colors group-hover:text-[#003d9b]">
                {item.name}
              </h3>
            </button>
            <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-[#6b7488]">
              {item.description}
            </p>
          </div>

          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
            <span className="text-[13.5px] font-extrabold tracking-tight text-[#003d9b]">
              {formatRupiah(item.price)}
            </span>

            {hasOptions ? (
              <button
                type="button"
                onClick={() => setCustomizeModalItem(item)}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#b9cdf7] bg-white px-3.5 text-xs font-bold text-[#003d9b] transition-colors hover:border-[#003d9b] hover:bg-[#f3f7ff] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  tune
                </span>
                <span>Pilih</span>
              </button>
            ) : qtyInCart > 0 && cartItemId ? (
              <div className="flex items-center gap-0.5 rounded-full bg-[#eef3ff] p-1">
                <button
                  type="button"
                  onClick={() => updateCartQuantity(cartItemId, -1)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#003d9b] shadow-sm transition-colors hover:bg-[#003d9b] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                  aria-label={`Kurangi ${item.name}`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    remove
                  </span>
                </button>
                <span className="w-6 text-center text-xs font-extrabold tabular-nums text-[#071747]">
                  {qtyInCart}
                </span>
                <button
                  type="button"
                  onClick={() => updateCartQuantity(cartItemId, 1)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#003d9b] text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
                  aria-label={`Tambah ${item.name}`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => addToCart(item, 1)}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full bg-[#003d9b] px-3.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
                <span>Tambah</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  const activeSection = activeCategory === 'all' ? null : MENU_SECTION_BY_CATEGORY[activeCategory];
  const trimmedQuery = searchQuery.trim();
  const isFlatResult = activeCategory !== 'all' || trimmedQuery.length > 0;

  return (
    <div className="flex w-full flex-col">
      {/* Header: title, search, sort pills */}
      <section className="w-full border-b border-[#edf1fb] bg-gradient-to-b from-[#f4f8ff] via-[#fafbff] to-[#fcfbff] px-4 pb-4 pt-4 lg:px-6 lg:pb-5 lg:pt-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3.5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="block text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#bb0016]">
                Katalog Resmi Shi Boss
              </span>
              <h1 className="mt-0.5 font-display text-[26px] font-extrabold leading-tight tracking-tight text-[#071747] lg:text-4xl">
                Menu Lengkap
              </h1>
              <p className="mt-1 text-xs font-medium text-[#6b7488] lg:text-sm">
                {menuLoadStatus === 'ready'
                  ? `${menuItems.length} item tersedia · pilih favoritmu, bayar QRIS`
                  : 'Memuat katalog menu Shi Boss...'}
              </p>
            </div>
            <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-[#dce6fb] bg-white px-3 py-1.5 text-[11px] font-bold text-[#003d9b] shadow-sm sm:inline-flex">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                qr_code_2
              </span>
              QRIS / E-Wallet
            </span>
          </div>

          <div
            role="search"
            className="flex w-full items-center gap-2 rounded-2xl border border-[#dfe7fb] bg-white px-3.5 py-1 shadow-[0_4px_16px_rgba(7,23,71,0.04)] transition-colors focus-within:border-[#003d9b] lg:max-w-xl"
          >
            <span className="material-symbols-outlined text-[20px] text-[#8a93a6]" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              inputMode="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu favoritmu (susu, cokelat, roti, ayam)..."
              aria-label="Cari menu"
              className="h-10 w-full min-w-0 border-none bg-transparent text-[13px] text-[#071747] outline-none placeholder:text-[#8a93a6]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#6b7488] transition-colors hover:bg-[#f1f4ff] hover:text-[#071747]"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar" role="group" aria-label="Urutkan menu">
            <span className="hidden shrink-0 items-center gap-1 pr-1 text-[11px] font-semibold text-[#7b8499] sm:inline-flex">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                swap_vert
              </span>
              Urutkan
            </span>
            {SORT_OPTIONS.map((option) => {
              const active = sortBy === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setSortBy(option.key)}
                  aria-pressed={active}
                  className={`inline-flex h-8 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-[11.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-1 ${
                    active
                      ? 'border-[#003d9b] bg-[#003d9b] text-white shadow-sm'
                      : 'border-[#e1e8f8] bg-white text-[#4b5565] hover:border-[#b9cdf7] hover:text-[#003d9b]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sticky category tabs */}
      <div className="sticky top-14 z-30 border-b border-[#e9eefb] bg-[#fcfbff]/95 backdrop-blur-md lg:top-[72px]">
        <div className="mx-auto w-full max-w-7xl px-4 lg:px-6">
          <div
            role="tablist"
            aria-label="Kategori menu"
            className="no-scrollbar flex h-[52px] items-center gap-2 overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeCategory === 'all'}
              onClick={() => handleSelectCategory('all')}
              className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-1 ${
                activeCategory === 'all'
                  ? 'border-[#003d9b] bg-[#003d9b] text-white shadow-sm'
                  : 'border-[#e3e9f8] bg-white text-[#3f4a60] hover:border-[#b9cdf7] hover:text-[#003d9b]'
              }`}
            >
              <span>Semua</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                  activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-[#f1f4ff] text-[#003d9b]'
                }`}
              >
                {menuItems.length}
              </span>
            </button>

            {MENU_SECTIONS.map((section) => {
              const isActive = activeCategory === section.category;
              const count = menuItems.filter((item) => item.category === section.category).length;
              return (
                <button
                  key={section.category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectCategory(section.category)}
                  className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-1 ${
                    isActive
                      ? 'border-[#003d9b] bg-[#003d9b] text-white shadow-sm'
                      : 'border-[#e3e9f8] bg-white text-[#3f4a60] hover:border-[#b9cdf7] hover:text-[#003d9b]'
                  }`}
                >
                  <span>{section.shortLabel}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#f1f4ff] text-[#003d9b]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Catalog */}
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 pb-10 pt-4 lg:px-6 lg:pt-6">
        {menuLoadStatus === 'loading' && (
          <div role="status" className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3 rounded-2xl border border-[#e9eefb] bg-white p-2.5">
                <div className="h-[76px] w-[76px] shrink-0 animate-pulse rounded-xl bg-[#e9eefb]" />
                <div className="flex flex-1 flex-col gap-2">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-[#e9eefb]" />
                  <div className="h-3 w-full animate-pulse rounded bg-[#f1f4fb]" />
                  <div className="h-4 w-20 animate-pulse rounded bg-[#e9eefb]" />
                </div>
              </div>
            ))}
            <span className="sr-only">Memuat menu terbaru...</span>
          </div>
        )}

        {menuLoadStatus === 'unavailable' && (
          <p role="alert" className="rounded-2xl border border-dashed border-[#dfe7fb] bg-white px-4 py-8 text-center text-[13px] text-[#6b7488]">
            Katalog belum tersedia: koneksi menu belum dikonfigurasi.
          </p>
        )}

        {menuLoadStatus === 'error' && (
          <p role="alert" className="rounded-2xl border border-[#ffd6d2] bg-[#fff7f6] px-4 py-8 text-center text-[13px] text-[#bb0016]">
            Menu gagal dimuat. Coba muat ulang halaman.
          </p>
        )}

        {menuLoadStatus === 'ready' && !isFlatResult && (
          <div className="flex flex-col gap-7 lg:gap-9">
            {groupedSections.map((section) => (
              <section key={section.category} aria-labelledby={`section-${section.category}`}>
                <div className="mb-2.5 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONE_CLASSES[section.tone]}`}
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-[19px]">{section.icon}</span>
                    </span>
                    <div className="min-w-0">
                      <h2
                        id={`section-${section.category}`}
                        className="truncate font-display text-[15.5px] font-extrabold tracking-tight text-[#071747] lg:text-lg"
                      >
                        {section.title}
                      </h2>
                      <p className="truncate text-[11.5px] text-[#7b8499]">{section.description}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#f1f4ff] px-2.5 py-1 text-[10.5px] font-bold text-[#003d9b]">
                    {section.items.length} {section.unit}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-3">
                  {section.items.map(renderRow)}
                </div>
              </section>
            ))}

            {groupedSections.length === 0 && (
              <p className="rounded-2xl border border-[#e3e9f8] bg-white p-8 text-center text-sm text-[#6b7488]">
                Menu belum tersedia. Silakan muat ulang halaman.
              </p>
            )}
          </div>
        )}

        {menuLoadStatus === 'ready' && isFlatResult && (
          <div className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-[16px] font-extrabold tracking-tight text-[#071747] lg:text-lg">
                  {trimmedQuery
                    ? `Hasil pencarian "${trimmedQuery}"`
                    : activeSection?.title ?? 'Menu'}
                </h2>
                <p className="mt-0.5 text-[11.5px] text-[#7b8499]">
                  Menampilkan {sortedFlatItems.length} menu
                  {trimmedQuery ? ` untuk "${trimmedQuery}"` : ''}
                  {!trimmedQuery && activeSection ? ` · ${activeSection.description}` : ''}
                </p>
              </div>
              {(trimmedQuery || activeCategory !== 'all') && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="shrink-0 cursor-pointer rounded-full border border-[#dfe7fb] bg-white px-3 py-1.5 text-[11px] font-bold text-[#003d9b] transition-colors hover:bg-[#f1f4ff]"
                >
                  Reset
                </button>
              )}
            </div>

            {sortedFlatItems.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-3">
                {sortedFlatItems.map(renderRow)}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e3e9f8] bg-white px-6 py-12 text-center">
                <span className="material-symbols-outlined mb-2 text-[44px] text-[#c3cce0]" aria-hidden="true">
                  search_off
                </span>
                <h3 className="font-display text-base font-bold text-[#071747]">Menu Tidak Ditemukan</h3>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#6b7488]">
                  Coba kata kunci lain atau pilih kategori Semua untuk melihat pilihan menu lengkap Shi Boss.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 cursor-pointer rounded-full bg-[#003d9b] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#0052cc]"
                >
                  Reset Pencarian
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
