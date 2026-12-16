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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#071747] tracking-tight">
              Manajemen Menu
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-[#003d9b] border border-blue-200 font-bold">
              {menuItems.length} Menu Terdaftar
            </span>
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            Kelola seluruh katalog hidangan cafe, harga resmi Rupiah, deskripsi rasa, dan ketersediaan stok dapur.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={openAddModal}
            className="px-4 py-2.5 text-[13px] font-bold text-white bg-[#003d9b] hover:bg-[#0052cc] rounded-xl transition-colors shadow-2xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Menu</span>
          </button>
        </div>
      </div>

      {menuLoadStatus === 'loading' && <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">Memuat katalog menu dari Supabase...</p>}
      {(menuLoadStatus === 'error' || menuLoadStatus === 'unavailable') && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          {menuLoadStatus === 'unavailable' ? 'Supabase belum dikonfigurasi. Katalog admin belum dimuat.' : 'Katalog gagal dimuat dari Supabase. Data contoh tidak ditampilkan.'}
          <button type="button" onClick={() => window.location.reload()} className="ml-3 font-bold underline">Coba lagi</button>
        </div>
      )}

          {/* Filter & Search Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <div className="flex flex-col md:flex-row gap-3">
              {/* Search Field */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari berdasarkan nama menu, kode, atau bahan..."
                  className="w-full pl-9 pr-4 py-2.5 text-[13px] border border-slate-200 rounded-xl focus:outline-none focus:border-[#003d9b] focus:ring-1 focus:ring-[#003d9b]"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Availability Filter */}
              <div className="flex items-center gap-1.5 shrink-0">
                <label className="text-xs text-slate-500 font-medium whitespace-nowrap hidden sm:inline">
                  Status:
                </label>
                <div className="flex items-center p-0.5 bg-slate-100 rounded-xl border border-slate-200">
                  <button
                    onClick={() => {
                      setAvailabilityFilter('all');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      availabilityFilter === 'all'
                        ? 'bg-white text-[#071747] shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Semua
                  </button>
                  <button
                    onClick={() => {
                      setAvailabilityFilter('available');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      availabilityFilter === 'available'
                        ? 'bg-white text-emerald-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tersedia
                  </button>
                  <button
                    onClick={() => {
                      setAvailabilityFilter('unavailable');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      availabilityFilter === 'unavailable'
                        ? 'bg-white text-rose-800 shadow-2xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Habis
                  </button>
                </div>
              </div>
            </div>

            {/* Category Segmented Scroll Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {SHIBOSS_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat;
                const count =
                  cat === 'Semua'
                    ? menuItems.length
                    : menuItems.filter((i) => i.category === cat).length;

                return (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 border ${
                      isActive
                        ? 'bg-[#003d9b] text-white border-[#003d9b] shadow-2xs font-bold'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`text-xs px-1.5 py-0.5 rounded ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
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
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            {paginatedItems.length === 0 ? (
              // Empty State (Search / Filter)
              <div className="py-14 px-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[#071747]">Tidak Menemukan Menu</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Tidak ada menu yang sesuai dengan kata kunci &quot;{searchQuery}&quot; atau filter kategori terpilih.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="px-4 py-2.5 text-[13px] font-bold text-[#003d9b] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Semua Filter</span>
                </button>
              </div>
            ) : (
              // Populated Table
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[#faf8ff] text-xs text-slate-600 font-bold border-b border-slate-100">
                    <tr>
                      <th className="py-3.5 px-4 w-14 text-center">No.</th>
                      <th className="py-3.5 px-4 min-w-[280px]">Produk & Keterangan</th>
                      <th className="py-3.5 px-4">Kategori</th>
                      <th className="py-3.5 px-4 text-right">Harga Resmi</th>
                      <th className="py-3.5 px-4 text-center">Katalog Pelanggan</th>
                      <th className="py-3.5 px-4 text-center">Ketersediaan</th>
                      <th className="py-3.5 px-4 text-center w-28">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.map((item, index) => {
                      const itemNumber =
                        itemsPerPage === 0 ? index + 1 : (safePage - 1) * itemsPerPage + index + 1;

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-blue-50/25 transition-colors group"
                        >
                          {/* Row Number */}
                          <td className="py-3.5 px-4 text-center font-mono text-slate-400">
                            {itemNumber}
                          </td>

                          {/* Product Image & Name */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {/* Thumbnail with neutral fallback placeholder */}
                              <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center relative">
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => {
                                      // Neutral fallback placeholder
                                      (e.target as HTMLElement).style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  // Clean neutral placeholder with domain milk icon
                                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#f4f8ff] p-1 text-center text-slate-400">
                                    <Coffee className="h-5 w-5 text-[#003d9b]/60" aria-hidden="true" />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#071747] text-xs sm:text-sm">
                                    {item.name}
                                  </span>
                                  <span className="font-mono text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                    {item.code}
                                  </span>
                                  {item.badge && (
                                    <span className="text-xs px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                                  {item.description}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="text-slate-700 font-medium">{item.category}</span>
                          </td>

                          {/* Price */}
                          <td className="py-3.5 px-4 text-right font-mono font-bold text-[#071747] text-sm tabular-nums whitespace-nowrap">
                            {formatRupiah(item.price)}
                          </td>

                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${item.isCustomerVisible ? 'border-blue-200 bg-blue-50 text-blue-800' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
                              {item.isCustomerVisible ? 'Ditampilkan' : 'Admin saja'}
                            </span>
                          </td>

                          {/* Availability Toggle Switch */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <button
                              onClick={() => toggleItemAvailability(item.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                                item.isAvailable
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                  : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                              }`}
                              title="Klik untuk ubah ketersediaan di kasir & meja pelanggan"
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  item.isAvailable ? 'bg-emerald-600' : 'bg-rose-600'
                                }`}
                              />
                              <span>{item.isAvailable ? 'Tersedia' : 'Stok Habis'}</span>
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                onClick={() => openEditModal(item)}
                                className="p-1.5 text-slate-600 hover:text-[#003d9b] hover:bg-blue-50 rounded-lg transition-colors"
                                title="Edit data menu"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setItemToDelete(item)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                title="Hapus menu dari katalog"
                              >
                                <Trash2 className="w-4 h-4" />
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
              <div className="p-4 bg-[#faf8ff] border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <span>
                    Menampilkan <strong>{itemsPerPage === 0 ? 1 : (safePage - 1) * itemsPerPage + 1}</strong> -{' '}
                    <strong>
                      {itemsPerPage === 0
                        ? totalItems
                        : Math.min(safePage * itemsPerPage, totalItems)}
                    </strong>{' '}
                    dari <strong>{totalItems}</strong> menu
                  </span>

                  <span className="text-slate-300">|</span>

                  <label className="flex items-center gap-1.5 text-slate-500">
                    <span>Per halaman:</span>
                    <select
                      value={itemsPerPage}
                      onChange={(e) => {
                        setItemsPerPage(Number(e.target.value));
                        setCurrentPage(1);
                      }}
                      className="border border-slate-200 rounded-lg px-2 py-1 bg-white text-slate-700 font-medium focus:outline-none focus:border-[#003d9b]"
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
                      onClick={() => handlePageChange(safePage - 1)}
                      disabled={safePage === 1}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <span className="px-3 py-1 font-mono font-medium">
                      {safePage} / {totalPages}
                    </span>

                    <button
                      onClick={() => handlePageChange(safePage + 1)}
                      disabled={safePage === totalPages}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 transition-colors"
                      aria-label="Halaman selanjutnya"
                    >
                      <ChevronRight className="w-4 h-4" />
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
        title="Hapus Menu dari Katalog"
        description="Tindakan ini akan menghapus produk dari daftar meja kasir dan web pemesanan pelanggan."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900">
            Apakah Anda yakin ingin menghapus <strong>&quot;{itemToDelete?.name}&quot;</strong> ({itemToDelete?.code})?
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              onClick={() => setItemToDelete(null)}
              className="px-4 py-2.5 text-[13px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Batal
            </button>
            <button
              onClick={confirmDelete}
              className="px-4 py-2.5 text-[13px] font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors shadow-2xs"
            >
              Ya, Hapus Menu
            </button>
          </div>
        </div>
      </AdminModal>
    </div>
  );
};
