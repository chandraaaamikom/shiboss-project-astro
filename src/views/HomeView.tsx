import React from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { MenuThumb } from '../components/MenuThumb';
import { BUSINESS, HOURS_LABEL, isOpenNow, ratingLabel, waLink } from '../lib/business';
import { MENU_CATEGORY_COVERS, MENU_SECTIONS } from '../data/menuCategories';
import { hasCustomization } from '../lib/menuOptions';

export const HomeView: React.FC = () => {
  const {
    setCurrentView,
    tableLabel,
    addToCart,
    setCustomizeModalItem,
    setIsWaiterModalOpen,
    menuItems,
    menuLoadStatus,
  } = useOrder();
  const open = isOpenNow();
  const isTableChosen = tableLabel !== '—';

  const popularItems = menuItems.filter((item) => item.isPopular);
  const heroIds = ['susu-coklat', 'susu-murni', 'susu-oreo'];
  const curatedHero = heroIds
    .map((id) => menuItems.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => item !== undefined);
  const featuredItems = (
    curatedHero.length === heroIds.length ? curatedHero : popularItems.length > 0 ? popularItems : menuItems
  ).slice(0, 3);

  const categoryCards = MENU_SECTIONS.map((section) => {
    const items = menuItems.filter((item) => item.category === section.category);
    const cover = items.find((item) => item.id === MENU_CATEGORY_COVERS[section.category] && item.image?.trim());
    const photo = cover ?? items.find((item) => item.image?.trim());
    return {
      category: section.category,
      shortLabel: section.shortLabel,
      title: section.title,
      count: items.length,
      unit: section.unit,
      photo: photo?.image ?? '',
      fallbackName: photo?.name ?? items[0]?.name ?? section.title,
    };
  });

  const pickItem = (item: (typeof featuredItems)[number]) => {
    if (hasCustomization(item)) {
      setCustomizeModalItem(item);
    } else {
      addToCart(item, 1);
    }
  };

  const openCategory = (category: string) => {
    window.location.assign(`/menu?kategori=${encodeURIComponent(category)}`);
  };

  return (
    <div className="flex w-full flex-col">
      {/* Hero + search */}
      <section className="border-b border-app-border bg-white px-4 pb-6 pt-5 lg:px-6 lg:pb-10 lg:pt-10">
        <div className="mx-auto w-full max-w-6xl">
          <div className="inline-flex items-center gap-2 rounded-lg border border-app-border bg-app-canvas px-3 py-1.5 text-xs font-medium text-text-secondary">
            <span className="material-symbols-outlined text-[16px] text-brand-blue" aria-hidden="true">table_restaurant</span>
            <span className="font-semibold text-brand-blue">
              {isTableChosen ? `Meja ${tableLabel}` : 'Pilih nomor meja saat checkout'}
            </span>
            <span className="text-app-border-strong" aria-hidden="true">·</span>
            <span>Diantar pramusaji</span>
          </div>

          <h1 className="mt-4 max-w-md font-display text-[28px] font-bold leading-[1.15] tracking-tight text-brand-blue lg:max-w-xl lg:text-5xl">
            Rasa segar,
            <br />
            setiap hari
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-text-secondary lg:max-w-lg lg:text-base">
            Nikmati kemurnian 100% susu sapi segar pilihan, racikan rasa istimewa, camilan renyah, dan makanan hangat
            langsung di mejamu.
          </p>

          <form action="/menu" method="get" role="search" className="mt-5 flex w-full max-w-xl items-center gap-2 rounded-xl border border-app-border-strong bg-app-canvas px-3 py-1 transition-colors focus-within:border-brand-blue focus-within:bg-white">
            <span className="material-symbols-outlined text-[20px] text-text-muted" aria-hidden="true">search</span>
            <input
              type="search"
              name="q"
              placeholder="Cari menu"
              aria-label="Cari menu"
              className="h-10 w-full border-none bg-transparent text-base text-ink-deep outline-none placeholder:text-text-muted sm:text-sm"
            />
          </form>

          <button
            type="button"
            onClick={() => setCurrentView('menu')}
            className="mt-3 inline-flex h-12 w-full max-w-xl cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-blue px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-blue-hover active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
          >
            <span>Pesan sekarang</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
          </button>

          <div className="mt-4 flex max-w-xl flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-text-secondary">
            <span className={`inline-flex items-center gap-1.5 ${open ? 'text-emerald-700' : 'text-brand-red'}`}>
              <span className={`h-2 w-2 rounded-full ${open ? 'bg-emerald-500' : 'bg-brand-red'}`} aria-hidden="true" />
              {open ? 'Buka sekarang' : 'Tutup'}
            </span>
            <span className="tabular-nums">{BUSINESS.openTime} – {BUSINESS.closeTime} WIB</span>
            <span className="inline-flex items-center gap-1 tabular-nums text-brand-blue">
              <span className="material-symbols-outlined text-[16px] text-honey" aria-hidden="true">star</span>
              {ratingLabel()} ({BUSINESS.reviewCount} ulasan)
            </span>
          </div>
        </div>
      </section>

      {/* Menu Favorit */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-6 lg:px-6 lg:pt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink-deep lg:text-xl">
            Menu favorit
          </h2>
          <button
            type="button"
            onClick={() => setCurrentView('menu')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-tint"
          >
            <span>Lihat semua</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
          </button>
        </div>

        {menuLoadStatus === 'loading' && (
          <div className="flex gap-3 overflow-hidden lg:grid lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="w-[144px] shrink-0 animate-pulse lg:w-auto">
                <div className="aspect-square rounded-xl bg-app-tint" />
                <div className="mt-2 h-3 w-3/4 rounded bg-app-tint" />
                <div className="mt-2 h-3 w-1/2 rounded bg-app-tint" />
              </div>
            ))}
          </div>
        )}

        {menuLoadStatus === 'ready' && featuredItems.length > 0 && (
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0">
            {featuredItems.map((item) => (
              <article
                key={item.id}
                className="flex w-[144px] shrink-0 snap-start flex-col rounded-2xl border border-app-border bg-white p-2 lg:w-auto lg:flex-row lg:items-center lg:gap-3 lg:p-3"
              >
                <button
                  type="button"
                  onClick={() => pickItem(item)}
                  className="group block cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                  aria-label={`Lihat ${item.name}`}
                >
                  <MenuThumb
                    name={item.name}
                    category={item.category}
                    image={item.image}
                    className="aspect-square w-full rounded-lg lg:h-24 lg:w-24 lg:shrink-0 lg:rounded-xl"
                  />
                </button>
                <div className="mt-2 flex min-w-0 flex-1 flex-col px-1 pb-1 lg:mt-0 lg:p-0">
                  {item.badge && (
                    <span className="mb-1 block text-[11px] font-medium text-brand-red">
                      {item.badge}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => pickItem(item)}
                    className="cursor-pointer text-left font-display text-sm font-semibold leading-snug text-ink-deep hover:text-brand-blue"
                  >
                    <span className="line-clamp-1">{item.name}</span>
                  </button>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold tabular-nums text-brand-blue">
                      {formatRupiah(item.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => pickItem(item)}
                      aria-label={`Tambah ${item.name}`}
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-brand-blue text-white transition-colors hover:bg-brand-blue-hover active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">add</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {(menuLoadStatus === 'error' || menuLoadStatus === 'unavailable') && (
          <p role="alert" className="rounded-2xl border border-dashed border-app-border-strong bg-white px-4 py-5 text-center text-sm text-text-secondary">
            Menu belum tersedia. Silakan coba lagi nanti.
          </p>
        )}
      </section>

      {/* Kategori Menu */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-6 lg:px-6 lg:pt-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink-deep lg:text-xl">
            Kategori menu
          </h2>
          <button
            type="button"
            onClick={() => setCurrentView('menu')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-lg px-2 py-1 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-tint"
          >
            <span>Semua</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categoryCards.map((category) => (
            <button
              key={category.category}
              type="button"
              onClick={() => openCategory(category.category)}
              className="group flex cursor-pointer flex-col rounded-2xl border border-app-border bg-white p-2 text-left transition-colors hover:border-app-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <MenuThumb
                name={category.fallbackName}
                category={category.category}
                image={category.photo}
                className="h-[72px] w-full rounded-lg lg:h-24"
              />
              <span className="mt-2 block truncate px-1 font-display text-sm font-semibold leading-tight text-ink-deep group-hover:text-brand-blue">
                {category.shortLabel}
              </span>
              <span className="mt-0.5 block px-1 pb-1 text-xs font-normal tabular-nums text-text-muted">
                {menuLoadStatus === 'ready' ? `${category.count} ${category.unit}` : 'Lihat menu'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Info kedai ringkas di mobile, lengkap dengan peta di desktop */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-6 pt-6 lg:px-6 lg:pb-10 lg:pt-8">
        <div className="grid gap-5 rounded-2xl border border-app-border bg-white p-4 lg:grid-cols-5 lg:gap-6 lg:p-6">
          <div className="flex flex-col gap-4 lg:col-span-3 lg:justify-between">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold tracking-tight text-ink-deep lg:text-xl">
                  Mampir ke kedai
                </h2>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                    open ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-[#ffd6d2] bg-[#fff5f4] text-brand-red'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${open ? 'bg-emerald-500' : 'bg-brand-red'}`} aria-hidden="true" />
                  {open ? 'Buka sekarang' : 'Tutup'}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-text-secondary">
                {BUSINESS.address.street}, {BUSINESS.address.area}, {BUSINESS.address.region}
              </p>

              <p className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-text-secondary">
                <span className="material-symbols-outlined text-[16px] text-brand-blue" aria-hidden="true">schedule</span>
                <span>{HOURS_LABEL}</span>
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <a
                href={BUSINESS.directionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover sm:h-10 sm:w-auto"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">near_me</span>
                <span>Petunjuk arah</span>
              </a>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <a
                  href={waLink('Halo Shi Boss, saya mau tanya soal lokasi dan jam buka.')}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-3 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-canvas sm:px-4"
                >
                  <img src="/assets/brands/whatsapp.svg" alt="" className="h-4 w-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsWaiterModalOpen(true)}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#ffd6d2] bg-[#fff7f6] px-3 text-xs font-semibold text-brand-red transition-colors hover:bg-[#ffebe9] sm:px-4"
                >
                  <span className="material-symbols-outlined shrink-0 text-[16px]" aria-hidden="true">room_service</span>
                  <span>Panggil pelayan</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-app-border pt-3 text-xs text-text-muted">
              <span className="whitespace-nowrap">
                Telepon:{' '}
                <a href={BUSINESS.phoneHref} className="font-medium tabular-nums text-brand-blue hover:underline">
                  {BUSINESS.phone}
                </a>
              </span>
              <span className="whitespace-nowrap">Plus Code: {BUSINESS.plusCode}</span>
            </div>
          </div>

          <div className="hidden lg:col-span-2 lg:block">
            <iframe
              title="Peta lokasi Susu Segar Shi Boss di Condongcatur"
              src={BUSINESS.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[220px] w-full rounded-xl border border-app-border"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
