import React, { useState, useMemo } from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { MenuThumb } from '../components/MenuThumb';
import { MenuCategory, MenuItem } from '../types';
import { MENU_SECTIONS } from '../data/menuCategories';

const TONE_CLASSES = {
  blue: 'bg-[#dae2ff] text-[#003d9b]',
  red: 'bg-[#ffdad6] text-[#bb0016]',
  amber: 'bg-[#fff2d1] text-[#8a5300]',
  violet: 'bg-[#f0e4ff] text-[#5b2a86]',
  green: 'bg-[#d9f5ef] text-[#00695c]',
} as const;

export const MenuView: React.FC = () => {
  const {
    tableLabel,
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

  const activeCategory = menuCategory;
  const [sortBy, setSortBy] = useState<'populer' | 'termurah' | 'termahal'>('populer');

  // Filter & sort
  const filteredItems = useMemo(() => {
    let result = [...menuItems];

    // Search query filter
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (item) => item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (activeCategory !== 'all') {
      result = result.filter((item) => item.category === activeCategory);
    }

    // Sort
    if (sortBy === 'termurah') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'termahal') {
      result.sort((a, b) => b.price - a.price);
    } else {
      // Populer
      result.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0));
    }

    return result;
  }, [menuItems, searchQuery, activeCategory, sortBy]);

  // Group items by category when "all" is active; sections follow the catalog order.
  const groupedSections = useMemo(
    () =>
      MENU_SECTIONS.map((section) => ({
        ...section,
        count: filteredItems.filter((item) => item.category === section.category).length,
      })).filter((section) => section.count > 0),
    [filteredItems],
  );

  // Helper to find total count of a menu item in cart
  const getItemCartQuantity = (itemId: string) => {
    return cartItems
      .filter((ci) => ci.item.id === itemId)
      .reduce((acc, curr) => acc + curr.quantity, 0);
  };

  const getFirstCartItemId = (itemId: string) => {
    return cartItems.find((ci) => ci.item.id === itemId)?.cartItemId;
  };

  const renderCard = (item: MenuItem) => {
    const qtyInCart = getItemCartQuantity(item.id);
    const cartItemId = getFirstCartItemId(item.id);
    const hasOptions = (item.optionGroups?.length ?? 0) > 0;

    return (
      <article
        key={item.id}
        className="group flex flex-col justify-between rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm transition-colors hover:border-[#c3c6d6]"
      >
        <div className="flex flex-col gap-3">
          <div className="relative">
            <MenuThumb
              name={item.name}
              category={item.category}
              image={item.image}
              className="aspect-[4/3] w-full rounded-xl"
            />
            {item.badge && (
              <span className="absolute left-2 top-2 rounded-full bg-[#bb0016] px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                {item.badge}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            <h3 className="line-clamp-1 text-[15px] font-bold text-[#071747]">{item.name}</h3>
            <p className="line-clamp-2 text-[13px] leading-relaxed text-[#434654]">{item.description}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-[#ebedff] pt-3">
          <span className="text-base font-extrabold text-[#003d9b]">
            {formatRupiah(item.price)}
          </span>

          {hasOptions ? (
            <button
              onClick={() => setCustomizeModalItem(item)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#003d9b] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">tune</span>
              <span>Pilih</span>
            </button>
          ) : qtyInCart > 0 && cartItemId ? (
            <div className="flex items-center gap-1 rounded-full bg-[#e4e7ff] p-1">
              <button
                onClick={() => updateCartQuantity(cartItemId, -1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-lg font-bold text-[#003d9b] shadow-sm transition-colors hover:bg-[#003d9b] hover:text-white"
                type="button"
                aria-label={`Kurangi ${item.name}`}
              >
                −
              </button>
              <span className="w-6 text-center text-xs font-bold text-[#071747]">
                {qtyInCart}
              </span>
              <button
                onClick={() => updateCartQuantity(cartItemId, 1)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#003d9b] text-lg font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc]"
                type="button"
                aria-label={`Tambah ${item.name}`}
              >
                +
              </button>
            </div>
          ) : (
            <button
              onClick={() => addToCart(item, 1)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#003d9b] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
              type="button"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Tambah</span>
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="flex flex-col w-full relative">
      {/* Interactive Dine-In Filter Bar & Header */}
      <section className="w-full bg-[#f3f2ff] px-4 md:px-6 py-8 border-b border-[#D0E2FF]">
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          {/* Context & Banner */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="inline-flex items-center gap-1.5 text-[#003d9b] text-xs font-bold uppercase tracking-wider">
                <span className="material-symbols-outlined text-[16px]">restaurant_menu</span>
                <span>Katalog Resmi Meja {tableLabel}</span>
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold text-[#071747] tracking-tight">
                Menu Shi Boss
              </h1>
              <p className="text-xs md:text-sm text-[#434654] max-w-xl">
                Pilih favoritmu dan nikmati kesegarannya langsung di Meja {tableLabel}! Pesanan langsung terkirim ke dapur.
              </p>
            </div>
          </div>

          {/* Search & Sorting Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
            <div className="md:col-span-8 flex items-center bg-white rounded-xl px-4 py-2.5 shadow-xs border border-[#c3c6d6] focus-within:border-[#003d9b] focus-within:shadow-sm transition-shadow">
              <span className="material-symbols-outlined text-[#737685] text-[22px] mr-2">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu favoritmu (susu, cokelat, roti, ayam, nasi)..."
                className="w-full bg-transparent border-none outline-none text-xs md:text-sm text-[#071747] placeholder:text-[#737685]"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-[#737685] hover:text-[#071747] text-xs font-bold"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              )}
            </div>

            <div className="md:col-span-4 flex items-center bg-white rounded-xl px-4 py-2.5 shadow-xs border border-[#c3c6d6] relative">
              <span className="material-symbols-outlined text-[#737685] text-[20px] mr-2">
                sort
              </span>
              <label className="sr-only" htmlFor="sortDropdown">
                Urutkan Menu
              </label>
              <select
                id="sortDropdown"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full bg-transparent text-xs md:text-sm font-semibold text-[#071747] outline-none cursor-pointer pr-6 appearance-none"
              >
                <option value="populer">Terpopuler</option>
                <option value="termurah">Harga Terendah</option>
                <option value="termahal">Harga Tertinggi</option>
              </select>
              <span className="material-symbols-outlined text-[#737685] pointer-events-none absolute right-4 text-[18px]">
                expand_more
              </span>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar">
            <button
              onClick={() => setMenuCategory('all')}
              aria-pressed={activeCategory === 'all'}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs md:text-sm font-bold transition-all cursor-pointer ${
                activeCategory === 'all'
                  ? 'bg-[#003d9b] text-white shadow-sm'
                  : 'bg-white text-[#071747] hover:bg-[#e4e7ff] border border-[#D0E2FF]'
              }`}
            >
              <span>Semua</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeCategory === 'all' ? 'bg-white/20 text-white' : 'bg-[#ebedff] text-[#003d9b]'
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
                  onClick={() => setMenuCategory(section.category)}
                  aria-pressed={isActive}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs md:text-sm font-bold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#003d9b] text-white shadow-sm'
                      : 'bg-white text-[#071747] hover:bg-[#e4e7ff] border border-[#D0E2FF]'
                  }`}
                >
                  <span>{section.title}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-[#ebedff] text-[#003d9b]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {menuLoadStatus !== 'ready' && (
        <div role={menuLoadStatus === 'loading' ? 'status' : 'alert'} className="mx-auto mt-6 max-w-7xl rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
          {menuLoadStatus === 'loading' && 'Memuat menu terbaru...'}
          {menuLoadStatus === 'unavailable' && 'Katalog belum tersedia: koneksi Supabase belum dikonfigurasi.'}
          {menuLoadStatus === 'error' && 'Menu gagal dimuat dari Supabase. Coba muat ulang halaman.'}
        </div>
      )}

      {/* Main Catalog Content */}
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 flex flex-col gap-10 w-full mb-28">
        {/* If searching or category is active, display filtered or sectioned view */}
        {menuLoadStatus === 'ready' && activeCategory === 'all' && !searchQuery ? (
          <>
            {groupedSections.map((section) => (
              <section key={section.category} className="flex flex-col gap-4">
                <div className="flex items-center justify-between pb-1 border-b border-[#ebedff]">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${TONE_CLASSES[section.tone]}`}>
                      <span className="material-symbols-outlined text-[18px]">{section.icon}</span>
                    </div>
                    <div>
                      <h2 className="font-bold text-lg md:text-xl text-[#071747]">{section.title}</h2>
                      <p className="text-xs text-[#434654]">{section.description}</p>
                    </div>
                  </div>
                  <span className="text-xs text-[#003d9b] font-bold hidden sm:inline-block">
                    {section.count} {section.unit}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {filteredItems
                    .filter((item) => item.category === section.category)
                    .map(renderCard)}
                </div>
              </section>
            ))}
            {groupedSections.length === 0 && (
              <p className="rounded-2xl border border-[#D0E2FF] bg-white p-6 text-center text-sm text-[#434654]">
                Menu belum tersedia. Silakan muat ulang halaman.
              </p>
            )}
          </>
        ) : menuLoadStatus === 'ready' ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1 border-b border-[#ebedff]">
              <span className="text-sm font-bold text-[#071747]">
                Menampilkan {filteredItems.length} menu{' '}
                {searchQuery ? `untuk "${searchQuery}"` : ''}
              </span>
            </div>
            {filteredItems.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredItems.map(renderCard)}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-2xl border border-[#D0E2FF] p-6">
                <span className="material-symbols-outlined text-[#c3c6d6] text-[48px] mb-2">
                  search_off
                </span>
                <h3 className="font-bold text-base text-[#071747]">Menu Tidak Ditemukan</h3>
                <p className="text-xs text-[#434654] mt-1 max-w-sm">
                  Coba kata kunci lain atau pilih kategori Semua untuk melihat pilihan menu lengkap Shi Boss.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setMenuCategory('all');
                  }}
                  className="mt-4 px-4 py-2 rounded-full bg-[#003d9b] text-white text-xs font-bold"
                >
                  Reset Pencarian
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
