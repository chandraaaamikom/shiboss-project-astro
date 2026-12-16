import React from 'react';
import { useOrder } from '../context/OrderContext';
import { MASCOT_LOGO_URL } from '../lib/brand';
import { BUSINESS, HOURS_LABEL, isOpenNow, ratingLabel, waLink } from '../lib/business';

export const Footer: React.FC = () => {
  const { tableLabel, setIsWaiterModalOpen } = useOrder();
  const open = isOpenNow();

  return (
    <footer className="mt-10 hidden w-full border-t border-[#f0f3fb] bg-white lg:block">
      <div className="w-full px-4 md:px-6 py-10 max-w-7xl mx-auto flex flex-col md:flex-row items-start justify-between gap-8">
        {/* Brand Overview */}
        <div className="flex flex-col gap-2 max-w-sm">
          <div className="flex items-center gap-2">
            <img
              alt="Logo Susu Segar Shi Boss"
              className="h-8 w-auto object-contain"
              src={MASCOT_LOGO_URL}
              width={72}
              height={40}
            />
            <span className="font-bold text-base md:text-lg text-[#003d9b]">
              {BUSINESS.name}
            </span>
          </div>
          <p className="text-xs text-[#434654] leading-relaxed">
            Susu sapi segar murni berpadu dengan aneka racikan rasa legendaris dan camilan hangat renyah khas Nusantara untuk menemani santap santai di tempat.
          </p>
          <span className="text-xs text-[#bb0016] font-bold tracking-wide mt-1">
            {BUSINESS.tagline}
          </span>
          <a
            href={BUSINESS.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex w-max items-center gap-1 text-xs font-bold text-[#003d9b] transition-colors hover:text-[#0052cc]"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">star</span>
            {ratingLabel()} dari {BUSINESS.reviewCount} ulasan Google
          </a>
        </div>

        {/* Location & Opening Hours */}
        <div className="flex flex-col gap-1.5">
          <span className="font-bold text-sm text-[#071747]">Lokasi Outlet Dine-In</span>
          <a
            href={BUSINESS.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-1.5 text-[#434654] text-xs transition-colors hover:text-[#003d9b]"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[#003d9b] text-[18px] mt-0.5">
              location_on
            </span>
            <span>
              {BUSINESS.address.street}
              <br />
              {BUSINESS.address.area}
              <br />
              {BUSINESS.address.region}
              <span className="mt-0.5 block text-[#737685]">Plus Code: {BUSINESS.plusCode}</span>
            </span>
          </a>
          <a
            href={BUSINESS.directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-0.5 inline-flex w-max items-center gap-1 text-xs font-bold text-[#003d9b] transition-colors hover:text-[#0052cc]"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">near_me</span>
            Petunjuk arah
          </a>
          <div className="flex items-center gap-1.5 text-[#434654] text-xs mt-2">
            <span aria-hidden="true" className="material-symbols-outlined text-[#003d9b] text-[18px]">
              schedule
            </span>
            <span>{HOURS_LABEL}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${open ? 'bg-[#00c978]' : 'bg-[#bb0016]'}`}
            />
            <span className={open ? 'text-[#00794a]' : 'text-[#bb0016]'}>
              {open ? 'Buka sekarang' : `Tutup · buka ${BUSINESS.openTime}`}
            </span>
          </div>
        </div>

        {/* Dine-in Help & Socials */}
        <div className="flex flex-col gap-1.5">
          <span className="font-bold text-sm text-[#071747]">Bantuan Pelayan Meja</span>
          <div className="flex items-center gap-1.5 text-xs text-[#434654]">
            <span aria-hidden="true" className="material-symbols-outlined text-[#bb0016] text-[18px]">
              support_agent
            </span>
            <span>Butuh bantuan di meja? Hubungi kasir/crew:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={waLink(`Halo Shi Boss, saya di Meja ${tableLabel} dan butuh bantuan.`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 bg-[#ebedff] px-3 py-1.5 rounded-lg text-[#003d9b] text-xs font-bold transition-colors hover:bg-[#dce1ff]"
            >
              <img src="/assets/brands/whatsapp.svg" alt="" className="h-4 w-4" />
              <span>WhatsApp: {BUSINESS.phone}</span>
            </a>
            <button
              onClick={() => setIsWaiterModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[#faf8ff] border border-[#ffdad6] text-[#bb0016] text-xs font-bold hover:bg-[#ffdad6]/40 transition-colors cursor-pointer"
            >
              Panggil Crew
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#737685]">Ikuti kami</span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={BUSINESS.socials.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ebedff] px-2.5 py-1.5 text-[11px] font-bold text-[#003d9b] transition-colors hover:bg-[#dce1ff]"
                >
                  <img src="/assets/brands/instagram.svg" alt="" className="h-3.5 w-3.5" />
                  Instagram
                </a>
                <a
                  href={BUSINESS.socials.tiktok}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ebedff] px-2.5 py-1.5 text-[11px] font-bold text-[#003d9b] transition-colors hover:bg-[#dce1ff]"
                >
                  <img src="/assets/brands/tiktok.svg" alt="" className="h-3.5 w-3.5" />
                  TikTok
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#737685]">Pesan antar</span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={BUSINESS.delivery.grab}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ebedff] px-2.5 py-1.5 text-[11px] font-bold text-[#003d9b] transition-colors hover:bg-[#dce1ff]"
                >
                  <img src="/assets/brands/grab.svg" alt="" className="h-3.5 w-3.5" />
                  GrabFood
                </a>
                <a
                  href={BUSINESS.delivery.gofood}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ebedff] px-2.5 py-1.5 text-[11px] font-bold text-[#003d9b] transition-colors hover:bg-[#dce1ff]"
                >
                  <img src="/assets/brands/gojek.svg" alt="" className="h-3.5 w-3.5" />
                  GoFood
                </a>
                <a
                  href={BUSINESS.delivery.shopeefood}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ebedff] px-2.5 py-1.5 text-[11px] font-bold text-[#003d9b] transition-colors hover:bg-[#dce1ff]"
                >
                  <img src="/assets/brands/shopee.svg" alt="" className="h-3.5 w-3.5" />
                  ShopeeFood
                </a>
              </div>
            </div>

            <a
              href={BUSINESS.phoneHref}
              className="mt-0.5 inline-flex w-max items-center gap-1 text-[11px] font-semibold text-[#434654] transition-colors hover:text-[#003d9b]"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">call</span>
              Telepon {BUSINESS.phone}
            </a>
          </div>
        </div>
      </div>

      <div className="w-full border-t border-[#e4e7ff] py-3 text-center text-xs text-[#737685]">
        © {new Date().getFullYear()} {BUSINESS.name}. Pesanan Dine-in Meja {tableLabel}. Seluruh hak cipta dilindungi.
      </div>
    </footer>
  );
};
