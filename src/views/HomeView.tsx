import React from 'react';
import { useOrder } from '../context/OrderContext';
import { formatRupiah } from '../lib/format';
import { MenuThumb } from '../components/MenuThumb';
import { BUSINESS, HOURS_LABEL, isOpenNow, ratingLabel, waLink } from '../lib/business';

export const HomeView: React.FC = () => {
  const { setCurrentView, tableLabel, addToCart, setCustomizeModalItem, menuItems, menuLoadStatus } = useOrder();
  const open = isOpenNow();

  const popularItems = menuItems.filter((item) => item.isPopular);
  const heroIds = ['susu-coklat', 'susu-murni', 'susu-oreo'];
  const curatedHero = heroIds
    .map((id) => menuItems.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => item !== undefined);
  const featuredItems = (curatedHero.length === heroIds.length
    ? curatedHero
    : popularItems.length > 0
      ? popularItems
      : menuItems
  ).slice(0, 3);

  const favoriteItems = (popularItems.length > 0 ? popularItems : menuItems).slice(0, 6);
  const categoryCards = [
    {
      title: 'Minuman Susu Segar',
      description: 'Susu murni aneka rasa lezat, es cokelat pekat, & es teh wangi.',
      icon: 'local_cafe',
      count: menuItems.filter((item) => item.category === 'minuman').length,
      unit: 'varian',
      tone: 'blue' as const,
    },
    {
      title: 'Snack & Camilan',
      description: 'Kentang goreng renyah, roti bakar lumer gurih, sosis, & cireng salju.',
      icon: 'bakery_dining',
      count: menuItems.filter((item) => item.category === 'snack').length,
      unit: 'pilihan',
      tone: 'red' as const,
    },
    {
      title: 'Makanan Berat',
      description: 'Nasi ayam crispy pedas gurih, chicken katsu, & rice bowl mantap.',
      icon: 'dinner_dining',
      count: menuItems.filter((item) => item.category === 'makanan').length,
      unit: 'menu',
      tone: 'blue' as const,
    },
  ];
  const isTableChosen = tableLabel !== '—';

  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-cream-canvas px-4 py-8 md:px-6 lg:py-16">
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-center gap-10 lg:flex-row lg:gap-12">
          {/* Left Column: Copy & Badges */}
          <div className="flex flex-1 flex-col items-start gap-5">
            {/* Live Dine-in Table Notice */}
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#D0E2FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#434654]">
              <span className="h-2 w-2 rounded-full bg-[#bb0016]" aria-hidden="true"></span>
              <span className="font-bold text-[#003d9b]">{isTableChosen ? `Meja ${tableLabel}` : 'Meja belum dipilih'}</span>
              <span className="text-[#c3c6d6]" aria-hidden="true">•</span>
              <span>Pesan di meja, diantar pramusaji</span>
            </div>

            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#bb0016]">
                Susu Segar, Rasa Juara!
              </span>
              <h1 className="max-w-md text-[2rem] font-extrabold leading-[1.1] tracking-tight text-[#003d9b] md:text-5xl">
                Rasa Segar,
                <br />
                Setiap Hari!
              </h1>
            </div>

            <p className="max-w-xl text-[15px] leading-relaxed text-[#434654] md:text-base">
              Nikmati kemurnian 100% susu sapi segar pilihan, racikan rasa istimewa, camilan renyah, dan makanan hangat langsung di meja santapmu.
            </p>

            {/* CTA Action Buttons */}
            <div className="flex w-full flex-wrap items-center gap-3 pt-1 sm:w-auto">
              <button
                onClick={() => setCurrentView('menu')}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#003d9b] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0052cc] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 sm:w-auto cursor-pointer"
              >
                <span>Lihat Menu Lengkap</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>

            {/* Dine-in Quick Facilities */}
            <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#ebedff] pt-4 text-[13px] font-semibold text-[#434654]">
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-[#003d9b]">schedule</span>
                <span>Buka {BUSINESS.openTime} – {BUSINESS.closeTime} WIB</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-[#003d9b]">storefront</span>
                <span>Dine-in &amp; bawa pulang</span>
              </div>
              <a
                href={BUSINESS.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 transition-colors hover:text-[#003d9b]"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-[#ffbb26]">star</span>
                <span>{ratingLabel()} · {BUSINESS.reviewCount} ulasan</span>
              </a>
            </div>
          </div>

          {/* Right Column: Visual Showcase Trio */}
          <div className="relative w-full flex-1">
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#D0E2FF] bg-white p-3 shadow-sm sm:grid-cols-3 md:p-4">
              {featuredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => ((item.optionGroups?.length ?? 0) > 0 ? setCustomizeModalItem(item) : addToCart(item, 1))}
                  className="group flex flex-col gap-2 rounded-xl border border-[#ebedff] bg-[#fbfaff] p-2.5 text-left transition-colors hover:border-[#c3c6d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] cursor-pointer"
                >
                  <MenuThumb
                    name={item.name}
                    category={item.category}
                    image={item.image}
                    className="aspect-[4/3] w-full rounded-lg"
                  />
                  <span className="line-clamp-1 text-[13px] font-bold text-[#071747]">{item.name}</span>
                  <span className="text-xs font-bold text-[#003d9b]">{formatRupiah(item.price)}</span>
                </button>
              ))}
              {menuLoadStatus === 'loading' && (
                <p role="status" className="col-span-full py-6 text-center text-[13px] text-[#737685]">Memuat menu…</p>
              )}
              {(menuLoadStatus === 'error' || menuLoadStatus === 'unavailable') && (
                <p role="alert" className="col-span-full py-6 text-center text-[13px] text-[#737685]">Menu belum tersedia. Silakan coba lagi nanti.</p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Category Navigation Shortcuts */}
      <section className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 md:py-10">
        <div className="mb-5 flex items-end justify-between gap-3">
          <h2 className="text-xl font-bold text-[#071747] md:text-2xl">Kategori Menu</h2>
          <button
            onClick={() => setCurrentView('menu')}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] font-bold text-[#003d9b] transition-colors hover:bg-[#f3f2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] cursor-pointer"
          >
            <span>Semua Kategori</span>
            <span className="material-symbols-outlined text-[18px]">chevron_right</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {categoryCards.map((category) => {
            const isRed = category.tone === 'red';
            const iconTone = isRed ? 'bg-[#ffdad6] text-[#bb0016]' : 'bg-[#dae2ff] text-[#003d9b]';
            const textTone = isRed ? 'group-hover:text-[#bb0016]' : 'group-hover:text-[#003d9b]';
            const countTone = isRed ? 'text-[#bb0016]' : 'text-[#003d9b]';

            return (
              <button
                key={category.title}
                type="button"
                onClick={() => setCurrentView('menu')}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#D0E2FF] bg-white p-5 text-left shadow-sm transition-colors hover:border-[#c3c6d6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] cursor-pointer"
              >
                <div className="flex flex-col">
                  <span className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${iconTone}`}>
                    <span className="material-symbols-outlined text-[24px]">{category.icon}</span>
                  </span>
                  <span className={`text-[15px] font-bold text-[#071747] transition-colors ${textTone}`}>
                    {category.title}
                  </span>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#434654]">{category.description}</p>
                </div>
                <div className="-mx-5 -mb-5 mt-4 flex items-center justify-between bg-[#f8f7ff] px-5 py-2.5">
                  <span className={`text-xs font-bold ${countTone}`}>
                    {category.count > 0 ? `${category.count} ${category.unit}` : 'Lihat pilihan'}
                  </span>
                  <span className={`material-symbols-outlined text-[18px] transition-transform group-hover:translate-x-0.5 ${countTone}`}>
                    arrow_forward
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Menu Grid (Menu Favorit) */}
      <section className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 md:py-10">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#bb0016]">
              <span className="material-symbols-outlined text-[16px]">thumb_up</span>
              <span>Paling Sering Dipesan</span>
            </div>
            <h2 className="text-xl font-bold text-[#071747] md:text-2xl">Menu Favorit Shi Boss</h2>
          </div>
          <p className="max-w-xs text-[13px] text-[#434654] sm:text-right">
            Racikan murni dan olahan lezat terfavorit oleh tamu kedai.
          </p>
        </div>

        {favoriteItems.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favoriteItems.map((item) => (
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
                      <span className="absolute left-2 top-2 rounded-full bg-[#003d9b] px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-bold text-[#071747]">{item.name}</span>
                    <span className="line-clamp-1 text-[13px] text-[#434654]">{item.description}</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#ebedff] pt-3">
                  <span className="text-base font-extrabold text-[#003d9b]">
                    {formatRupiah(item.price)}
                  </span>
                  <button
                    onClick={() => ((item.optionGroups?.length ?? 0) > 0 ? setCustomizeModalItem(item) : addToCart(item, 1))}
                    aria-label={`Tambah ${item.name}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#003d9b] px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0052cc] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    <span>Tambah</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#D0E2FF] bg-white px-6 py-10 text-center">
            <p role={menuLoadStatus === 'loading' ? 'status' : 'alert'} className="text-[13px] text-[#434654]">
              {menuLoadStatus === 'loading'
                ? 'Memuat menu favorit…'
                : 'Menu favorit belum tersedia. Silakan lihat katalog lengkap.'}
            </p>
          </div>
        )}

        {/* Browse Full Menu Trigger */}
        <div className="mt-7 flex w-full justify-center">
          <button
            onClick={() => setCurrentView('menu')}
            className="inline-flex items-center gap-2 rounded-full border border-[#D0E2FF] bg-white px-6 py-3 text-sm font-bold text-[#003d9b] shadow-sm transition-colors hover:bg-[#f3f2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2 cursor-pointer"
          >
            <span>Lihat Semua Menu{menuItems.length > 0 ? ` (${menuItems.length} Item)` : ''}</span>
            <span className="material-symbols-outlined text-[18px]">restaurant_menu</span>
          </button>
        </div>
      </section>

      {/* How Dine-In Ordering Works at Table */}
      <section className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 md:py-10">
        <div className="rounded-2xl border border-[#dce1ff] bg-[#f3f2ff] p-6 md:p-8">
          <div className="mx-auto mb-6 max-w-lg text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#bb0016]">
              Langkah Mudah
            </span>
            <h2 className="mt-1 text-xl font-bold text-[#071747] md:text-2xl">
              {isTableChosen ? `Santai di Meja ${tableLabel}` : 'Santai di Kedai Kami'}
            </h2>
            <p className="mt-1 text-[13px] text-[#434654]">
              Tak perlu antre di kasir. Nikmati layanan cepat langsung ke mejamu.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex items-start gap-3 rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#003d9b] text-base font-bold text-white">
                1
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-sm font-bold text-[#071747]">Pilih Menu Favorit</span>
                <p className="text-[13px] leading-relaxed text-[#434654]">
                  Eksplorasi susu segar murni, cemilan hangat, atau paket hemat.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#003d9b] text-base font-bold text-white">
                2
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-sm font-bold text-[#071747]">Kirim Pesanan Meja</span>
                <p className="text-[13px] leading-relaxed text-[#434654]">
                  Konfirmasi pesanan tanpa ribet mengetik ulang alamat pengantaran.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-[#D0E2FF] bg-white p-4 shadow-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#bb0016] text-base font-bold text-white">
                3
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-sm font-bold text-[#071747]">Pesanan Diantar</span>
                <p className="text-[13px] leading-relaxed text-[#434654]">
                  Pramusaji mengantarkan hidangan segar langsung ke mejamu.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Location & opening hours */}
      <section className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 md:py-10">
        <div className="grid gap-5 rounded-2xl border border-[#D0E2FF] bg-white p-5 shadow-sm md:grid-cols-5 md:p-6">
          <div className="flex flex-col gap-4 md:col-span-3">
            <div>
              <h2 className="text-xl font-bold text-[#071747] md:text-2xl">Mampir ke Kedai</h2>
              <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[#434654] md:text-sm">
                {BUSINESS.address.street}, {BUSINESS.address.area}, {BUSINESS.address.region}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${
                  open
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-[#ffdad6] bg-[#fff5f4] text-[#bb0016]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${open ? 'bg-emerald-500' : 'bg-[#bb0016]'}`}
                />
                {open ? 'Buka sekarang' : 'Tutup'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dce1ff] bg-[#f3f2ff] px-3 py-1.5 text-[#071747]">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#003d9b]">schedule</span>
                {HOURS_LABEL}
              </span>
              <a
                href={BUSINESS.mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dce1ff] bg-white px-3 py-1.5 text-[#071747] transition-colors hover:border-[#003d9b]"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#ffbb26]">star</span>
                {ratingLabel()} · {BUSINESS.reviewCount} ulasan
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={BUSINESS.directionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#003d9b] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#0052cc] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">near_me</span>
                Petunjuk Arah
              </a>
              <a
                href={waLink('Halo Shi Boss, saya mau tanya soal lokasi dan jam buka.')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#D0E2FF] bg-white px-5 py-2.5 text-xs font-bold text-[#003d9b] transition-colors hover:bg-[#f3f2ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0052cc] focus-visible:ring-offset-2"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[18px]">chat</span>
                WhatsApp
              </a>
            </div>
            <p className="text-xs text-[#737685]">
              Telepon: <a href={BUSINESS.phoneHref} className="font-semibold text-[#003d9b] hover:underline">{BUSINESS.phone}</a>
              <span className="mx-1.5" aria-hidden="true">·</span>
              Plus Code: {BUSINESS.plusCode}
            </p>
          </div>

          <div className="md:col-span-2">
            <iframe
              title="Peta lokasi Susu Segar Shi Boss di Condongcatur"
              src={BUSINESS.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-56 w-full rounded-xl border border-[#D0E2FF] md:h-full md:min-h-[260px]"
            />
          </div>
        </div>
      </section>
    </div>
  );
};
