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
      <section className="relative overflow-hidden bg-gradient-to-b from-[#f2f6ff] via-[#f9fbff] to-[#fcfbff] px-4 pb-5 pt-4 lg:px-6 lg:pb-10 lg:pt-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#dbe6ff]/60 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-6xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#dfe7fb] bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-[#4b5565] shadow-[0_2px_10px_rgba(7,23,71,0.04)]">
            <span className="material-symbols-outlined text-[15px] text-[#003d9b]" aria-hidden="true">table_restaurant</span>
            <span className="font-bold text-[#003d9b]">
              {isTableChosen ? `Meja ${tableLabel}` : 'Pesan nomor meja saat checkout'}
            </span>
            <span className="text-[#c3c9d9]" aria-hidden="true">•</span>
            <span>Diantar pramusaji</span>
          </div>

          <span className="mt-4 block text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#bb0016]">
            Susu Segar, Rasa Juara!
          </span>
          <h1 className="mt-1.5 max-w-md font-display text-[30px] font-extrabold leading-[1.1] tracking-tight text-[#003d9b] lg:max-w-xl lg:text-5xl">
            Rasa Segar,
            <br />
            Setiap Hari!
          </h1>
          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-[#4b5565] lg:max-w-lg lg:text-[15px]">
            Nikmati kemurnian 100% susu sapi segar pilihan, racikan rasa istimewa, camilan renyah, dan makanan hangat
            langsung di mejamu.
          </p>

          <form action="/menu" method="get" role="search" className="mt-4 flex w-full max-w-xl items-center gap-2 rounded-2xl border border-[#dfe7fb] bg-white px-3.5 py-1 shadow-[0_4px_16px_rgba(7,23,71,0.04)] focus-within:border-[#003d9b]">
            <span className="material-symbols-outlined text-[20px] text-[#8a93a6]" aria-hidden="true">search</span>
            <input
              type="search"
              name="q"
              placeholder="Cari menu favoritmu..."
              aria-label="Cari menu favoritmu"
              className="h-10 w-full border-none bg-transparent text-[13px] text-[#071747] outline-none placeholder:text-[#8a93a6]"
            />
          </form>

          <button
            type="button"
            onClick={() => setCurrentView('menu')}
            className="mt-3 inline-flex h-12 w-full max-w-xl cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#003d9b] px-6 text-sm font-bold text-white shadow-[0_10px_24px_rgba(0,61,155,0.24)] transition-colors hover:bg-[#0052cc] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
          >
            <span>Lihat Menu</span>
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
          </button>

          <div className="mt-3.5 flex max-w-xl flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px] font-semibold text-[#5b6578]">
            <span className={`inline-flex items-center gap-1.5 ${open ? 'text-emerald-700' : 'text-[#bb0016]'}`}>
              <span className={`h-2 w-2 rounded-full ${open ? 'bg-emerald-500' : 'bg-[#bb0016]'}`} aria-hidden="true" />
              {open ? 'Buka sekarang' : 'Tutup'}
            </span>
            <span>{BUSINESS.openTime} – {BUSINESS.closeTime} WIB</span>
            <span className="inline-flex items-center gap-1 text-[#003d9b]">
              <span className="material-symbols-outlined text-[15px] text-[#ffbb26]" aria-hidden="true">star</span>
              {ratingLabel()} ({BUSINESS.reviewCount} ulasan)
            </span>
          </div>
        </div>
      </section>

      {/* Menu Favorit */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-2 lg:px-6 lg:pt-6">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <span className="flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#bb0016]">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">thumb_up</span>
              Paling sering dipesan
            </span>
            <h2 className="mt-0.5 font-display text-[18px] font-extrabold tracking-tight text-[#071747] lg:text-xl">
              Menu Favorit Shi Boss
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('menu')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-full px-2 py-1 text-xs font-bold text-[#003d9b] transition-colors hover:bg-[#eef3ff]"
          >
            <span>Lihat semua</span>
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
          </button>
        </div>

        {menuLoadStatus === 'loading' && (
          <div className="flex gap-3 overflow-hidden lg:grid lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="w-[138px] shrink-0 animate-pulse lg:w-auto">
                <div className="aspect-square rounded-2xl bg-[#e9eeff]" />
                <div className="mt-2 h-3 w-3/4 rounded bg-[#e9eeff]" />
                <div className="mt-1.5 h-3 w-1/2 rounded bg-[#e9eeff]" />
              </div>
            ))}
          </div>
        )}

        {menuLoadStatus === 'ready' && featuredItems.length > 0 && (
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0">
            {featuredItems.map((item) => (
              <article
                key={item.id}
                className="flex w-[138px] shrink-0 snap-start flex-col rounded-2xl border border-[#e6ecfa] bg-white p-2 shadow-[0_4px_14px_rgba(7,23,71,0.04)] lg:w-auto lg:flex-row lg:items-center lg:gap-3 lg:p-3"
              >
                <button
                  type="button"
                  onClick={() => pickItem(item)}
                  className="group block cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] rounded-xl"
                  aria-label={`Lihat ${item.name}`}
                >
                  <MenuThumb
                    name={item.name}
                    category={item.category}
                    image={item.image}
                    className="aspect-square w-full rounded-xl lg:h-24 lg:w-24 lg:shrink-0"
                  />
                </button>
                <div className="mt-2 flex min-w-0 flex-1 flex-col lg:mt-0">
                  {item.badge && (
                    <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-wide text-[#bb0016]">
                      {item.badge}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => pickItem(item)}
                    className="cursor-pointer text-left font-display text-[12.5px] font-bold leading-snug text-[#071747] hover:text-[#003d9b] lg:text-sm"
                  >
                    <span className="line-clamp-1">{item.name}</span>
                  </button>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-extrabold text-[#003d9b] lg:text-sm">
                      {formatRupiah(item.price)}
                    </span>
                    <button
                      type="button"
                      onClick={() => pickItem(item)}
                      aria-label={`Tambah ${item.name}`}
                      className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#003d9b] text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
                    >
                      <span className="material-symbols-outlined text-[17px]" aria-hidden="true">add</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {(menuLoadStatus === 'error' || menuLoadStatus === 'unavailable') && (
          <p role="alert" className="rounded-2xl border border-dashed border-[#dfe7fb] bg-white px-4 py-5 text-center text-[13px] text-[#6b7280]">
            Menu belum tersedia. Silakan coba lagi nanti.
          </p>
        )}
      </section>

      {/* Kategori Menu */}
      <section className="mx-auto w-full max-w-6xl px-4 pt-6 lg:px-6 lg:pt-8">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="font-display text-[18px] font-extrabold tracking-tight text-[#071747] lg:text-xl">
            Kategori Menu
          </h2>
          <button
            type="button"
            onClick={() => setCurrentView('menu')}
            className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-full px-2 py-1 text-xs font-bold text-[#003d9b] transition-colors hover:bg-[#eef3ff]"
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
              className="group flex cursor-pointer flex-col rounded-2xl border border-[#e6ecfa] bg-white p-2 text-left shadow-[0_4px_14px_rgba(7,23,71,0.04)] transition-all hover:-translate-y-0.5 hover:border-[#c9d8fb] hover:shadow-[0_10px_24px_rgba(7,23,71,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc]"
            >
              <MenuThumb
                name={category.fallbackName}
                category={category.category}
                image={category.photo}
                className="h-[72px] w-full rounded-xl lg:h-24"
              />
              <span className="mt-2 block truncate font-display text-[13px] font-bold leading-tight text-[#071747] group-hover:text-[#003d9b]">
                {category.shortLabel}
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-[#7b8499]">
                {menuLoadStatus === 'ready' ? `${category.count} ${category.unit}` : 'Lihat menu'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Info kedai ringkas di mobile, lengkap dengan peta di desktop */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-4 pt-6 lg:px-6 lg:pb-10 lg:pt-8">
        <div className="grid gap-4 rounded-3xl border border-[#e6ecfa] bg-white p-4 shadow-[0_4px_14px_rgba(7,23,71,0.04)] lg:grid-cols-5 lg:gap-6 lg:p-6">
          <div className="flex flex-col gap-3 lg:col-span-3">
            <div>
              <h2 className="font-display text-[17px] font-extrabold tracking-tight text-[#071747] lg:text-xl">
                Mampir ke Kedai
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#5b6578] lg:text-sm">
                {BUSINESS.address.street}, {BUSINESS.address.area}, {BUSINESS.address.region}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
                  open ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-[#ffdad6] bg-[#fff5f4] text-[#bb0016]'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${open ? 'bg-emerald-500' : 'bg-[#bb0016]'}`} aria-hidden="true" />
                {open ? 'Buka sekarang' : 'Tutup'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#e6ecfa] bg-[#f6f8ff] px-2.5 py-1 text-[#071747]">
                <span className="material-symbols-outlined text-[14px] text-[#003d9b]" aria-hidden="true">schedule</span>
                {HOURS_LABEL}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={BUSINESS.directionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#003d9b] px-4 py-2 text-[11.5px] font-bold text-white transition-colors hover:bg-[#0052cc]"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">near_me</span>
                Petunjuk Arah
              </a>
              <a
                href={waLink('Halo Shi Boss, saya mau tanya soal lokasi dan jam buka.')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e6ecfa] bg-white px-4 py-2 text-[11.5px] font-bold text-[#003d9b] transition-colors hover:bg-[#f4f7ff]"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chat</span>
                WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setIsWaiterModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#ffdad6] bg-[#fff7f6] px-4 py-2 text-[11.5px] font-bold text-[#bb0016] transition-colors hover:bg-[#ffdad6]/50"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">room_service</span>
                Panggil Pelayan
              </button>
            </div>
            <p className="text-[11px] text-[#8a93a6]">
              Telepon:{' '}
              <a href={BUSINESS.phoneHref} className="font-semibold text-[#003d9b] hover:underline">
                {BUSINESS.phone}
              </a>
              <span className="mx-1.5" aria-hidden="true">·</span>
              Plus Code: {BUSINESS.plusCode}
            </p>
          </div>

          <div className="hidden lg:col-span-2 lg:block">
            <iframe
              title="Peta lokasi Susu Segar Shi Boss di Condongcatur"
              src={BUSINESS.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full min-h-[220px] w-full rounded-2xl border border-[#e6ecfa]"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
