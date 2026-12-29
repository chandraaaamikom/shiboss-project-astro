import React, { useEffect, useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Filter,
  Edit2,
  Trash2,
  Check,
  X,
  Coffee,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { SHIBOSS_CATEGORIES } from '../../data/menuCategories';
import { AdminMenuItem, ShibossCategory } from '../../types/admin';
import { StatusBadge } from '../../components/admin/Badge';
import { formatRupiah } from '../../lib/format';
import { AdminModal } from '../../components/admin/AdminModal';

export const MenuManagementView: React.FC = () => {
  const {
    menuItems,
    menuLoadStatus,
    openAddModal,
    openEditModal,
    deleteMenuItem,
    toggleItemAvailability,
  } = useAdmin();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'unavailable'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  // Delete Confirmation state
  const [itemToDelete, setItemToDelete] = useState<AdminMenuItem | null>(null);

  // Filtered Items
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.code.toLowerCase().includes(searchQuery.toLowerCase());

      const matchCategory =
        selectedCategory === 'Semua' || item.category === selectedCategory;

      const matchAvailability =
        availabilityFilter === 'all'
          ? true
          : availabilityFilter === 'available'
          ? item.isAvailable
          : !item.isAvailable;

      return matchSearch && matchCategory && matchAvailability;
    });
  }, [menuItems, searchQuery, selectedCategory, availabilityFilter]);

  // Pagination Math
  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, itemsPerPage === 0 ? 1 : Math.ceil(totalItems / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);

  // Keep the stored page in range when filtering or deleting shrinks the list.
  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedItems = useMemo(() => {
    if (itemsPerPage === 0) return filteredItems;
    const startIndex = (safePage - 1) * itemsPerPage;
    return filteredItems.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredItems, safePage, itemsPerPage]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('Semua');
    setAvailabilityFilter('all');
    setCurrentPage(1);
  };

  const confirmDelete = () => {
    if (itemToDelete) {
      deleteMenuItem(itemToDelete.id);
      setItemToDelete(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Header Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink-deep">
              Manajemen menu
            </h1>
            <span className="rounded-lg border border-app-border bg-white px-2.5 py-0.5 text-xs font-medium tabular-nums text-brand-blue">
              {menuItems.length} menu
            </span>
          </div>
          <p className="mt-1 max-w-xl text-sm text-text-secondary">
            Kelola katalog hidangan, harga resmi, deskripsi, dan ketersediaan stok.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-brand-blue px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-blue-hover"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span>Tambah menu</span>
        </button>
      </div>

      {menuLoadStatus === 'loading' && <p role="status" className="rounded-xl border border-app-border bg-app-tint/60 p-3 text-xs font-medium text-brand-blue">Memuat katalog menu dari Supabase...</p>}
      {(menuLoadStatus === 'error' || menuLoadStatus === 'unavailable') && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          {menuLoadStatus === 'unavailable' ? 'Supabase belum dikonfigurasi. Katalog admin belum dimuat.' : 'Katalog gagal dimuat dari Supabase. Data contoh tidak ditampilkan.'}
          <button type="button" onClick={() => window.location.reload()} className="ml-3 cursor-pointer font-semibold underline">Coba lagi</button>
        </div>
      )}

          {/* Filter & Search Bar */}
          <div className="space-y-3 rounded-2xl border border-app-border bg-white p-4">
            <div className="flex flex-col gap-3 md:flex-row">
              {/* Search Field */}
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" strokeWidth={1.75} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari nama atau kode menu"
                  className="w-full rounded-xl border border-app-border-strong py-2.5 pl-9 pr-9 text-sm text-ink-deep placeholder:text-text-muted focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-text-muted hover:text-ink-deep"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>

              {/* Availability Filter */}
              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden whitespace-nowrap text-xs font-medium text-text-muted sm:inline">
                  Status:
                </span>
                <div className="flex items-center rounded-xl border border-app-border bg-app-canvas p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setAvailabilityFilter('all');
                      setCurrentPage(1);
                    }}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs transition-colors ${
                      availabilityFilter === 'all'
                        ? 'bg-white font-semibold text-ink-deep'
                        : 'font-medium text-text-secondary hover:text-ink-deep'
                    }`}
                  >
                    Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvailabilityFilter('available');
                      setCurrentPage(1);
                    }}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs transition-colors ${
                      availabilityFilter === 'available'
                        ? 'bg-white font-semibold text-emerald-800'
                        : 'font-medium text-text-secondary hover:text-ink-deep'
                    }`}
                  >
                    Tersedia
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvailabilityFilter('unavailable');
                      setCurrentPage(1);
                    }}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs transition-colors ${
                      availabilityFilter === 'unavailable'
                        ? 'bg-white font-semibold text-rose-800'
                        : 'font-medium text-text-secondary hover:text-ink-deep'
                    }`}
                  >
                    Habis
                  </button>
                </div>
              </div>
            </div>

            {/* Category Segmented Scroll Tabs */}
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pt-0.5">
              {SHIBOSS_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat;
                const count =
                  cat === 'Semua'
                    ? menuItems.length
                    : menuItems.filter((i) => i.category === cat).length;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentPage(1);
                    }}
                    className={`flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                      isActive
                        ? 'border-brand-blue/20 bg-app-tint font-semibold text-brand-blue'
                        : 'border-app-border bg-white font-medium text-text-secondary hover:bg-app-canvas hover:text-ink-deep'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[11px] tabular-nums ${
                        isActive ? 'bg-white text-brand-blue' : 'bg-app-surface text-text-muted'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Table Container */}
          <div className="overflow-hidden rounded-2xl border border-app-border bg-white">
            {paginatedItems.length === 0 ? (
              // Empty State (Search / Filter)
              <div className="space-y-3 px-4 py-14 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-app-surface text-text-muted">
                  <Search className="h-5 w-5" strokeWidth={1.75} />
                </div>
                <h3 className="font-display text-base font-semibold text-ink-deep">Menu tidak ditemukan</h3>
                <p className="mx-auto max-w-sm text-xs text-text-secondary">
                  Tidak ada menu yang sesuai dengan kata kunci &quot;{searchQuery}&quot; atau filter kategori terpilih.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-app-border-strong bg-white px-4 py-2 text-xs font-semibold text-brand-blue transition-colors hover:bg-app-tint"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Reset filter</span>
                </button>
              </div>
            ) : (
              // Populated Table
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-app-border bg-app-canvas text-text-muted">
                    <tr>
                      <th className="w-12 px-4 py-3 text-center font-medium">No</th>
                      <th className="min-w-[280px] px-4 py-3 font-medium">Produk</th>
                      <th className="px-4 py-3 font-medium">Kategori</th>
                      <th className="px-4 py-3 text-right font-medium">Harga</th>
                      <th className="px-4 py-3 text-center font-medium">Katalog</th>
                      <th className="px-4 py-3 text-center font-medium">Status</th>
                      <th className="w-24 px-4 py-3 text-center font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-app-border">
                    {paginatedItems.map((item, index) => {
                      const itemNumber =
                        itemsPerPage === 0 ? index + 1 : (safePage - 1) * itemsPerPage + index + 1;

                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-app-canvas"
                        >
                          {/* Row Number */}
                          <td className="px-4 py-3 text-center tabular-nums text-text-muted">
                            {itemNumber}
                          </td>

                          {/* Product Image & Name */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {/* Thumbnail with neutral fallback placeholder */}
                              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-app-border bg-app-surface">
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="h-full w-full object-cover"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-app-tint/60 text-brand-blue/60">
                                    <Coffee className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-semibold text-ink-deep">
                                    {item.name}
                                  </span>
                                  <span className="rounded bg-app-surface px-1.5 py-0.5 font-mono text-[11px] text-text-muted">
                                    {item.code}
                                  </span>
                                  {item.badge && (
                                    <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 line-clamp-1 text-xs text-text-muted">
                                  {item.description}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-text-secondary">
                            {item.category}
                          </td>

                          {/* Price */}
                          <td className="whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums text-ink-deep">
                            {formatRupiah(item.price)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 text-center">
                            <span className={`rounded-lg border px-2 py-0.5 text-xs font-medium ${item.isCustomerVisible ? 'border-app-border-strong bg-app-tint text-brand-blue' : 'border-app-border bg-app-canvas text-text-muted'}`}>
                              {item.isCustomerVisible ? 'Ditampilkan' : 'Admin saja'}
                            </span>
                          </td>

                          {/* Availability Toggle Switch */}
                          <td className="whitespace-nowrap px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => toggleItemAvailability(item.id)}
                              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                                item.isAvailable
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                              }`}
                              title="Klik untuk ubah ketersediaan"
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  item.isAvailable ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              />
                              <span>{item.isAvailable ? 'Tersedia' : 'Stok habis'}</span>
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="whitespace-nowrap px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-app-tint hover:text-brand-blue"
                                title="Edit menu"
                                aria-label={`Edit ${item.name}`}
                              >
                                <Edit2 className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setItemToDelete(item)}
                                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-rose-50 hover:text-rose-600"
                                title="Hapus menu"
                                aria-label={`Hapus ${item.name}`}
                              >
                                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {paginatedItems.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-3 border-t border-app-border bg-app-canvas px-4 py-3 text-xs text-text-secondary sm:flex-row">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="tabular-nums">
                    Menampilkan <strong>{itemsPerPage === 0 ? 1 : (safePage - 1) * itemsPerPage + 1}</strong>–<strong>
                      {itemsPerPage === 0
                        ? totalItems
                        : Math.min(safePage * itemsPerPage, totalItems)}
                    </strong>{' '}
                    dari <strong>{totalItems}</strong> menu
                  </span>

                  <span className="text-app-border-strong">|</span>

                  <label className="flex items-center gap-1.5 text-text-muted">
                    <span>Per halaman:</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="rounded-lg border border-app-border-strong bg-white px-2 py-1 font-medium text-ink-deep focus:border-brand-blue focus:outline-none"
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                      <option value={0}>Semua ({totalItems})</option>
                    </select>
                  </label>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handlePageChange(safePage - 1)}
                      disabled={safePage === 1}
                      className="cursor-pointer rounded-lg border border-app-border-strong bg-white p-1.5 text-text-secondary transition-colors hover:bg-app-surface disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
                    </button>

                    <span className="px-3 py-1 font-medium tabular-nums">
                      {safePage} / {totalPages}
                    </span>

                    <button
                      type="button"
                      onClick={() => handlePageChange(safePage + 1)}
                      disabled={safePage === totalPages}
                      className="cursor-pointer rounded-lg border border-app-border-strong bg-white p-1.5 text-text-secondary transition-colors hover:bg-app-surface disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label="Halaman selanjutnya"
                    >
                      <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
      {/* Delete Confirmation Modal */}
      <AdminModal
        isOpen={!!itemToDelete}
        onClose={() => setItemToDelete(null)}
        title="Hapus menu dari katalog"
        description="Produk akan dihapus dari daftar kasir dan web pemesanan pelanggan."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
            Yakin ingin menghapus <strong>&quot;{itemToDelete?.name}&quot;</strong> (<span className="font-mono">{itemToDelete?.code}</span>)?
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setItemToDelete(null)}
              className="cursor-pointer rounded-xl bg-app-surface px-4 py-2 text-xs font-medium text-text-secondary transition-colors hover:bg-app-tint hover:text-ink-deep"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
            >
              Ya, hapus menu
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
};
