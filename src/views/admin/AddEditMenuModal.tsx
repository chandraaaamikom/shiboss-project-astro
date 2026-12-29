import React, { useState, useEffect } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { SHIBOSS_CATEGORIES } from '../../data/menuCategories';
import { formatRupiah } from '../../lib/format';
import { ShibossCategory, AdminMenuItem } from '../../types/admin';
import { AdminModal } from '../../components/admin/AdminModal';

export const AddEditMenuModal: React.FC = () => {
  const { isAddEditModalOpen, closeAddEditModal, editingItem, saveMenuItem, uploadMenuImage } = useAdmin();

  const isEdit = !!editingItem;

  // Form States
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ShibossCategory>('Special Susu');
  const [price, setPrice] = useState<number>(12000);
  const [description, setDescription] = useState('');
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [isCustomerVisible, setIsCustomerVisible] = useState<boolean>(false);
  const [imageUrl, setImageUrl] = useState<string>('');

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<{ name?: string; price?: string }>({});

  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setPrice(editingItem.price);
      setDescription(editingItem.description);
      setIsAvailable(editingItem.isAvailable);
      setIsCustomerVisible(editingItem.isCustomerVisible ?? false);
      setImageUrl(editingItem.image || '');
    } else {
      setName('');
      setCategory('Special Susu');
      setPrice(12000);
      setDescription('');
      setIsAvailable(true);
      setIsCustomerVisible(false);
      setImageUrl('');
    }
    setValidationErrors({});
    setIsUploading(false);
  }, [editingItem, isAddEditModalOpen]);

  const handleRemoveImage = () => {
    setImageUrl('');
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await uploadMenuImage(file);
      if (url) setImageUrl(url);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { name?: string; price?: string } = {};

    if (!name.trim()) {
      errors.name = 'Nama menu wajib diisi.';
    }
    if (!price || price < 1000) {
      errors.price = 'Harga menu minimal Rp1.000.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setIsSaving(true);
    try {
      await saveMenuItem({
        name: name.trim(),
        category,
        price,
        description: description.trim(),
        isAvailable,
        isCustomerVisible,
        image: imageUrl,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const availableCategories = SHIBOSS_CATEGORIES.filter((c) => c !== 'Semua') as ShibossCategory[];

  return (
    <AdminModal
      isOpen={isAddEditModalOpen}
      onClose={closeAddEditModal}
      title={isEdit ? `Edit menu: ${editingItem?.name}` : 'Tambah menu baru'}
      description="Lengkapi informasi menu untuk ditampilkan di kasir dan web pemesanan."
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name & Category Row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-deep" htmlFor="menu-name">
              Nama menu <span className="text-rose-500">*</span>
            </label>
            <input
              id="menu-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (validationErrors.name) setValidationErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder="Contoh: Susu Caramel"
              className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-ink-deep transition-colors placeholder:text-text-muted focus:outline-none ${
                validationErrors.name
                  ? 'border-rose-400 bg-rose-50/20 focus:border-rose-500 focus:ring-1 focus:ring-rose-500'
                  : 'border-app-border-strong focus:border-brand-blue focus:ring-1 focus:ring-brand-blue'
              }`}
            />
            {validationErrors.name && (
              <p className="mt-1 text-xs text-rose-600">{validationErrors.name}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-deep" htmlFor="menu-category">
              Kategori <span className="text-rose-500">*</span>
            </label>
            <select
              id="menu-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ShibossCategory)}
              className="w-full rounded-xl border border-app-border-strong bg-white px-3 py-2.5 text-sm text-ink-deep focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
            >
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Price & Availability Row */}
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-deep" htmlFor="menu-price">
              Harga resmi (Rp) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-text-muted">
                Rp
              </span>
              <input
                id="menu-price"
                type="number"
                step="500"
                value={price}
                onChange={(e) => {
                  setPrice(Number(e.target.value));
                  if (validationErrors.price)
                    setValidationErrors((p) => ({ ...p, price: undefined }));
                }}
                className={`w-full rounded-xl border py-2.5 pl-9 pr-3.5 text-sm font-semibold tabular-nums text-ink-deep transition-colors focus:outline-none ${
                  validationErrors.price
                    ? 'border-rose-400 focus:border-rose-500'
                    : 'border-app-border-strong focus:border-brand-blue'
                }`}
              />
            </div>
            {validationErrors.price && (
              <p className="mt-1 text-xs text-rose-600">{validationErrors.price}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-deep">
              Status ketersediaan
            </label>
            <div className="flex items-center gap-3 rounded-xl border border-app-border bg-app-canvas p-2.5">
              <button
                type="button"
                onClick={() => setIsAvailable(!isAvailable)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isAvailable ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                    isAvailable ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
              <span className="text-xs font-medium text-ink-deep">
                {isAvailable ? 'Tersedia untuk dipesan' : 'Stok habis / nonaktif'}
              </span>
            </div>
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl border border-app-border bg-app-canvas p-3 text-xs text-text-secondary">
          <input type="checkbox" checked={isCustomerVisible} onChange={(event) => setIsCustomerVisible(event.target.checked)} className="mt-0.5 accent-brand-blue" />
          <span><strong className="font-semibold text-ink-deep">Tampilkan di katalog pelanggan</strong><br />Jika tidak dicentang, menu hanya terlihat di panel admin.</span>
        </label>

        {/* Description */}
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-deep" htmlFor="menu-description">
            Deskripsi rasa &amp; komposisi
          </label>
          <textarea
            id="menu-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan rasa, bahan utama, atau porsi menu"
            className="w-full rounded-xl border border-app-border-strong px-3.5 py-2.5 text-sm text-ink-deep placeholder:text-text-muted focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
          />
        </div>

        {isEdit && (editingItem?.optionGroups?.length ?? 0) > 0 && (
          <div className="rounded-xl border border-app-border bg-app-canvas p-3">
            <p className="text-xs font-semibold text-ink-deep">Opsi kustomisasi</p>
            <ul className="mt-1.5 flex flex-col gap-1 text-xs text-text-secondary">
              {editingItem?.optionGroups?.map((group) => (
                <li key={group.id}>
                  <span className="font-medium text-ink-deep">{group.name}</span>
                  {group.required ? ' (wajib)' : ''}:{' '}
                  {group.options
                    .map((option) => `${option.name}${option.priceDelta > 0 ? ` +${formatRupiah(option.priceDelta)}` : ''}`)
                    .join(', ')}
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-xs text-text-muted">
              Opsi dan harga tambahan dikelola lewat katalog (seed/SQL) agar total pesanan tetap dihitung di server.
            </p>
          </div>
        )}

      {/* Product photo upload + URL fallback */}
      <div>
        <label className="mb-1 block text-xs font-medium text-ink-deep">Foto produk</label>
        <div className="flex flex-wrap items-center gap-2">
          <label className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white transition-colors ${isUploading ? 'cursor-wait bg-slate-400' : 'cursor-pointer bg-brand-blue hover:bg-brand-blue-hover'}`}>
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span>{isUploading ? 'Mengunggah...' : 'Unggah foto'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageUpload}
              disabled={isUploading || isSaving}
              className="hidden"
            />
          </label>
          <span className="text-xs text-text-muted">JPG/PNG/WEBP, maks. 5 MB. Tersimpan di Supabase Storage.</span>
        </div>
        <label className="mt-2 block text-xs font-medium text-text-secondary" htmlFor="menu-image-url">Atau tempel URL foto</label>
        <input id="menu-image-url" type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://..." className="mt-1 w-full rounded-xl border border-app-border-strong px-3.5 py-2.5 text-sm text-ink-deep placeholder:text-text-muted focus:border-brand-blue focus:outline-none" />
        {imageUrl && <div className="mt-3 flex items-center gap-3 rounded-xl border border-app-border bg-app-canvas p-3"><img src={imageUrl} alt={`Pratinjau ${name || 'foto menu'}`} className="h-14 w-14 rounded-xl border border-app-border object-cover" referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }} /><button type="button" onClick={handleRemoveImage} className="cursor-pointer text-xs font-medium text-rose-700 hover:underline">Hapus foto</button></div>}
      </div>

        {/* Save & Cancel Controls */}
        <div className="flex items-center justify-end gap-2.5 border-t border-app-border pt-4">
          <button
            type="button"
            onClick={closeAddEditModal}
            disabled={isSaving}
            className="cursor-pointer rounded-xl bg-app-surface px-4 py-2.5 text-xs font-medium text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="flex cursor-pointer items-center gap-2 rounded-xl bg-brand-blue px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <span>{isEdit ? 'Simpan perubahan' : 'Tambah ke katalog'}</span>
            )}
          </button>
        </div>
      </form>
    </AdminModal>
  );
};
