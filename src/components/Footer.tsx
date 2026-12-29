import React from 'react';
import { useOrder } from '../context/OrderContext';
import { MASCOT_LOGO_URL } from '../lib/brand';
import { BUSINESS, HOURS_LABEL, isOpenNow, ratingLabel, waLink } from '../lib/business';

export const Footer: React.FC = () => {
  const { tableLabel, setIsWaiterModalOpen } = useOrder();
  const open = isOpenNow();

  return (
    <footer className="mt-8 hidden w-full border-t border-app-border bg-white lg:block">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-12 items-start gap-8 px-6 py-10">
        {/* Brand Overview */}
        <div className="col-span-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <img
              alt="Logo Susu Segar Shi Boss"
              className="h-8 w-auto object-contain"
              src={MASCOT_LOGO_URL}
              width={72}
              height={40}
            />
            <span className="font-display text-base font-bold text-brand-blue">
              {BUSINESS.name}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">
            Susu sapi segar murni berpadu dengan aneka racikan rasa legendaris dan camilan hangat renyah khas Nusantara untuk menemani santap santai di tempat.
          </p>
          <span className="text-xs font-medium text-brand-red">
            {BUSINESS.tagline}
          </span>
          <a
            href={BUSINESS.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex w-max items-center gap-1.5 text-xs font-medium tabular-nums text-brand-blue transition-colors hover:text-brand-blue-hover"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-honey">star</span>
            {ratingLabel()} dari {BUSINESS.reviewCount} ulasan Google
          </a>
        </div>

        {/* Location & Opening Hours */}
        <div className="col-span-4 flex flex-col gap-2">
          <span className="font-display text-sm font-semibold text-ink-deep">Lokasi kedai</span>
          <a
            href={BUSINESS.mapsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-start gap-2 text-xs leading-relaxed text-text-secondary transition-colors hover:text-brand-blue"
          >
            <span aria-hidden="true" className="material-symbols-outlined mt-0.5 text-[16px] text-brand-blue">
              location_on
            </span>
            <span>
              {BUSINESS.address.street}
              <br />
              {BUSINESS.address.area}
              <br />
              {BUSINESS.address.region}
              <span className="mt-1 block text-text-muted">Plus Code: {BUSINESS.plusCode}</span>
            </span>
          </a>
          <div className="mt-1 flex items-center gap-2 text-xs tabular-nums text-text-secondary">
            <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-brand-blue">
              schedule
            </span>
            <span>{HOURS_LABEL}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${open ? 'bg-emerald-500' : 'bg-brand-red'}`}
            />
            <span className={open ? 'text-emerald-700' : 'text-brand-red'}>
              {open ? 'Buka sekarang' : `Tutup · buka ${BUSINESS.openTime}`}
            </span>
          </div>
          <a
            href={BUSINESS.directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex w-max items-center gap-1.5 text-xs font-semibold text-brand-blue transition-colors hover:text-brand-blue-hover"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">near_me</span>
            Petunjuk arah
          </a>
        </div>

        {/* Dine-in Help & Socials */}
        <div className="col-span-4 flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <span className="font-display text-sm font-semibold text-ink-deep">Bantuan di meja</span>
            <p className="text-xs text-text-secondary">
              Butuh bantuan di meja? Hubungi kasir atau pelayan:
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={waLink(`Halo Shi Boss, saya di Meja ${tableLabel} dan butuh bantuan.`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-app-border-strong bg-white px-3 text-xs font-medium tabular-nums text-brand-blue transition-colors hover:bg-app-canvas"
              >
                <img src="/assets/brands/whatsapp.svg" alt="" className="h-4 w-4" />
                <span>{BUSINESS.phone}</span>
              </a>
              <button
                type="button"
                onClick={() => setIsWaiterModalOpen(true)}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#ffd6d2] bg-[#fff7f6] px-3 text-xs font-medium text-brand-red transition-colors hover:bg-[#ffebe9]"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">room_service</span>
                <span>Panggil pelayan</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-text-muted">Ikuti kami</span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={BUSINESS.socials.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-app-surface px-3 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-tint"
                >
                  <img src="/assets/brands/instagram.svg" alt="" className="h-3.5 w-3.5" />
                  Instagram
                </a>
                <a
                  href={BUSINESS.socials.tiktok}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-app-surface px-3 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-tint"
                >
                  <img src="/assets/brands/tiktok.svg" alt="" className="h-3.5 w-3.5" />
                  TikTok
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-text-muted">Pesan antar</span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={BUSINESS.delivery.grab}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-app-surface px-3 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-tint"
                >
                  <img src="/assets/brands/grab.svg" alt="" className="h-3.5 w-3.5" />
                  GrabFood
                </a>
                <a
                  href={BUSINESS.delivery.gofood}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-app-surface px-3 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-tint"
                >
                  <img src="/assets/brands/gojek.svg" alt="" className="h-3.5 w-3.5" />
                  GoFood
                </a>
                <a
                  href={BUSINESS.delivery.shopeefood}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-app-surface px-3 py-1.5 text-xs font-medium text-brand-blue transition-colors hover:bg-app-tint"
                >
                  <img src="/assets/brands/shopee.svg" alt="" className="h-3.5 w-3.5" />
                  ShopeeFood
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full border-t border-app-border py-3 text-center text-xs text-text-muted">
        © {new Date().getFullYear()} {BUSINESS.name} · Pesanan dine-in Meja {tableLabel}
      </div>
    </footer>
  );
};
