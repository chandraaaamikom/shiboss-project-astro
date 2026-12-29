import type { AdminOrder, ShibossCategory } from '../types/admin';
import { formatDateTime } from './format';

export type AnalyticsPeriod = 'hourly' | 'daily' | 'weekly' | 'monthly';

export interface SalesBucket {
  key: string;
  label: string;
  sublabel?: string;
  revenue: number;
  verifiedRevenue: number;
  orderCount: number;
}

export interface TopMenuEntry {
  key: string;
  name: string;
  category: ShibossCategory;
  quantity: number;
  revenue: number;
}

export interface PeriodSummary {
  period: AnalyticsPeriod;
  periodLabel: string;
  rangeLabel: string;
  orders: AdminOrder[];
  validOrders: AdminOrder[];
  totalRevenue: number;
  verifiedRevenue: number;
  activeCount: number;
  completedCount: number;
  cancelledCount: number;
  averageOrderValue: number;
  series: SalesBucket[];
  topMenu: TopMenuEntry[];
}

const JAKARTA_TZ = 'Asia/Jakarta';
const SHIFT_HOURS = [17, 18, 19, 20, 21, 22, 23, 0, 1] as const;

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
] as const;

const jakartaPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: JAKARTA_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

interface JakartaParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
}

export function getJakartaParts(value: string | Date): JakartaParts | null {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = jakartaPartsFormatter.formatToParts(date);
  const read = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return {
    year: read('year'),
    month: read('month'),
    day: read('day'),
    hour: read('hour'),
    minute: read('minute'),
  };
}

function dayIndexFromYmd(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

function ymdFromDayIndex(dayIndex: number): { year: number; month: number; day: number } {
  const d = new Date(dayIndex * 86_400_000);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function formatDayKey(dayIndex: number): string {
  const { year, month, day } = ymdFromDayIndex(dayIndex);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatShortDay(dayIndex: number): string {
  const { month, day } = ymdFromDayIndex(dayIndex);
  return `${day} ${MONTH_SHORT_ID[month - 1]}`;
}

function formatMonthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/**
 * Operational day in Jakarta time for a 17.00–01.30 WIB shift.
 * Orders placed between 00.00 and 04.59 WIB belong to the shift that opened
 * the previous evening.
 */
export function getOperationalDayIndex(value: string | Date): number | null {
  const parts = getJakartaParts(value);
  if (!parts) return null;
  const calendarDay = dayIndexFromYmd(parts.year, parts.month, parts.day);
  return parts.hour < 5 ? calendarDay - 1 : calendarDay;
}

export function isVerifiedPayment(order: AdminOrder): boolean {
  return order.paymentStatus === 'terverifikasi' || order.paymentStatus === 'tunai_lunas';
}

export function formatShortRupiah(value: number): string {
  if (!value || value <= 0) return '–';
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    const rounded = millions >= 10 ? millions.toFixed(0) : millions.toFixed(1).replace(/\.0$/, '');
    return `${rounded.replace('.', ',')}jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}rb`;
  }
  return String(Math.round(value));
}

function buildTopMenu(validOrders: AdminOrder[], limit = 5): TopMenuEntry[] {
  const map = new Map<string, TopMenuEntry>();
  for (const order of validOrders) {
    for (const item of order.items) {
      const key = item.itemId || item.name;
      const existing = map.get(key);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += item.subtotal;
      } else {
        map.set(key, {
          key,
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          revenue: item.subtotal,
        });
      }
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, limit);
}

export function computeAnalyticsSummary(
  orders: AdminOrder[],
  period: AnalyticsPeriod,
  now: Date = new Date(),
): PeriodSummary {
  const nowParts = getJakartaParts(now) ?? { year: 2026, month: 1, day: 1, hour: 17, minute: 0 };
  const currentOpDay = getOperationalDayIndex(now) ?? dayIndexFromYmd(nowParts.year, nowParts.month, nowParts.day);

  let periodLabel = 'Per jam';
  let rangeLabel = '';
  let series: SalesBucket[] = [];
  let inPeriod: (order: AdminOrder) => boolean;

  if (period === 'hourly') {
    periodLabel = 'Per jam';
    rangeLabel = `Shift 17.00–01.30 WIB · ${formatShortDay(currentOpDay)}`;
    series = SHIFT_HOURS.map((hour) => ({
      key: String(hour).padStart(2, '0'),
      label: `${String(hour).padStart(2, '0')}.00`,
      revenue: 0,
      verifiedRevenue: 0,
      orderCount: 0,
    }));
    const bucketByHour = new Map<number, SalesBucket>(
      SHIFT_HOURS.map((hour, index) => [hour, series[index]]),
    );
    inPeriod = (order) => getOperationalDayIndex(order.createdAt) === currentOpDay;

    for (const order of orders) {
      if (order.orderStatus === 'dibatalkan') continue;
      if (!inPeriod(order)) continue;
      const parts = getJakartaParts(order.createdAt);
      if (!parts) continue;
      const bucket = bucketByHour.get(parts.hour);
      if (!bucket) continue;
      bucket.revenue += order.total;
      if (isVerifiedPayment(order)) bucket.verifiedRevenue += order.total;
      bucket.orderCount += 1;
    }
  } else if (period === 'daily') {
    periodLabel = 'Harian';
    const days = Array.from({ length: 7 }, (_, i) => currentOpDay - (6 - i));
    rangeLabel = `${formatShortDay(days[0])} – ${formatShortDay(days[days.length - 1])}`;
    series = days.map((dayIndex) => ({
      key: formatDayKey(dayIndex),
      label: formatShortDay(dayIndex),
      revenue: 0,
      verifiedRevenue: 0,
      orderCount: 0,
    }));
    const bucketByDay = new Map<number, SalesBucket>(
      days.map((dayIndex, index) => [dayIndex, series[index]]),
    );
    inPeriod = (order) => {
      const opDay = getOperationalDayIndex(order.createdAt);
      return opDay !== null && opDay >= days[0] && opDay <= days[days.length - 1];
    };

    for (const order of orders) {
      if (order.orderStatus === 'dibatalkan') continue;
      const opDay = getOperationalDayIndex(order.createdAt);
      if (opDay === null) continue;
      const bucket = bucketByDay.get(opDay);
      if (!bucket) continue;
      bucket.revenue += order.total;
      if (isVerifiedPayment(order)) bucket.verifiedRevenue += order.total;
      bucket.orderCount += 1;
    }
  } else if (period === 'weekly') {
    periodLabel = 'Mingguan';
    const weeks = Array.from({ length: 4 }, (_, i) => {
      const endDay = currentOpDay - (3 - i) * 7;
      const startDay = endDay - 6;
      return { index: i, startDay, endDay };
    });
    rangeLabel = `${formatShortDay(weeks[0].startDay)} – ${formatShortDay(weeks[weeks.length - 1].endDay)}`;
    series = weeks.map((week) => ({
      key: `w-${formatDayKey(week.startDay)}`,
      label: `Minggu ${week.index + 1}`,
      sublabel: `${formatShortDay(week.startDay)}–${formatShortDay(week.endDay)}`,
      revenue: 0,
      verifiedRevenue: 0,
      orderCount: 0,
    }));
    const firstDay = weeks[0].startDay;
    const lastDay = weeks[weeks.length - 1].endDay;
    inPeriod = (order) => {
      const opDay = getOperationalDayIndex(order.createdAt);
      return opDay !== null && opDay >= firstDay && opDay <= lastDay;
    };

    for (const order of orders) {
      if (order.orderStatus === 'dibatalkan') continue;
      const opDay = getOperationalDayIndex(order.createdAt);
      if (opDay === null || opDay < firstDay || opDay > lastDay) continue;
      const weekIdx = Math.floor((opDay - firstDay) / 7);
      const bucket = series[weekIdx];
      if (!bucket) continue;
      bucket.revenue += order.total;
      if (isVerifiedPayment(order)) bucket.verifiedRevenue += order.total;
      bucket.orderCount += 1;
    }
  } else {
    periodLabel = 'Bulanan';
    const months: Array<{ year: number; month: number; key: string; label: string }> = [];
    for (let i = 11; i >= 0; i -= 1) {
      const totalMonths = nowParts.year * 12 + (nowParts.month - 1) - i;
      const year = Math.floor(totalMonths / 12);
      const month = (totalMonths % 12) + 1;
      months.push({
        year,
        month,
        key: formatMonthKey(year, month),
        label: MONTH_SHORT_ID[month - 1],
      });
    }
    rangeLabel = `${months[0].label} ${months[0].year} – ${months[months.length - 1].label} ${months[months.length - 1].year}`;
    series = months.map((m) => ({
      key: m.key,
      label: m.label,
      sublabel: String(m.year),
      revenue: 0,
      verifiedRevenue: 0,
      orderCount: 0,
    }));
    const bucketByMonth = new Map<string, SalesBucket>(
      months.map((m, index) => [m.key, series[index]]),
    );
    inPeriod = (order) => {
      const parts = getJakartaParts(order.createdAt);
      if (!parts) return false;
      return bucketByMonth.has(formatMonthKey(parts.year, parts.month));
    };

    for (const order of orders) {
      if (order.orderStatus === 'dibatalkan') continue;
      const parts = getJakartaParts(order.createdAt);
      if (!parts) continue;
      const bucket = bucketByMonth.get(formatMonthKey(parts.year, parts.month));
      if (!bucket) continue;
      bucket.revenue += order.total;
      if (isVerifiedPayment(order)) bucket.verifiedRevenue += order.total;
      bucket.orderCount += 1;
    }
  }

  const periodOrders = orders.filter(inPeriod);
  const validOrders = periodOrders.filter((order) => order.orderStatus !== 'dibatalkan');
  const totalRevenue = validOrders.reduce((sum, order) => sum + order.total, 0);
  const verifiedRevenue = validOrders
    .filter(isVerifiedPayment)
    .reduce((sum, order) => sum + order.total, 0);
  const activeCount = validOrders.filter((order) => order.orderStatus !== 'selesai').length;
  const completedCount = validOrders.filter((order) => order.orderStatus === 'selesai').length;
  const cancelledCount = periodOrders.filter((order) => order.orderStatus === 'dibatalkan').length;
  const averageOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

  return {
    period,
    periodLabel,
    rangeLabel,
    orders: periodOrders,
    validOrders,
    totalRevenue,
    verifiedRevenue,
    activeCount,
    completedCount,
    cancelledCount,
    averageOrderValue,
    series,
    topMenu: buildTopMenu(validOrders, 5),
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  // Neutralize spreadsheet formula injection when opened in Excel.
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildSalesCsv(summary: PeriodSummary): string {
  const lines: string[] = [];
  const row = (cells: Array<string | number | null | undefined>) => {
    lines.push(cells.map(escapeCsvCell).join(','));
  };

  row(['Laporan Penjualan Kedai Susu Segar Shi Boss']);
  row(['Periode', summary.periodLabel, summary.rangeLabel]);
  row(['Total Omzet (non-batal)', summary.totalRevenue]);
  row(['Omzet Terverifikasi', summary.verifiedRevenue]);
  row(['Rata-rata Transaksi', summary.averageOrderValue]);
  row(['Pesanan Aktif', summary.activeCount]);
  row(['Pesanan Selesai', summary.completedCount]);
  row(['Pesanan Dibatalkan', summary.cancelledCount]);
  row([]);

  row(['Ringkasan Grafik', 'Rentang', 'Jumlah Pesanan', 'Omzet (Rp)', 'Terverifikasi (Rp)']);
  for (const bucket of summary.series) {
    row([bucket.label, bucket.sublabel ?? '', bucket.orderCount, bucket.revenue, bucket.verifiedRevenue]);
  }
  row([]);

  row(['Menu Terlaris', 'Kategori', 'Jumlah Terjual', 'Omzet (Rp)']);
  for (const item of summary.topMenu) {
    row([item.name, item.category, item.quantity, item.revenue]);
  }
  row([]);

  row([
    'Kode Pesanan',
    'Waktu (WIB)',
    'Meja',
    'Pelanggan',
    'Menu',
    'Metode Pembayaran',
    'Status Pembayaran',
    'Status Pesanan',
    'Subtotal (Rp)',
    'Total (Rp)',
  ]);
  for (const order of summary.orders) {
    const itemsLabel = order.items.map((item) => `${item.quantity}x ${item.name}`).join('; ');
    row([
      order.id,
      formatDateTime(order.createdAt),
      order.tableNumber,
      order.customerName,
      itemsLabel,
      order.paymentMethod.toUpperCase(),
      order.paymentStatus,
      order.orderStatus,
      order.subtotal,
      order.total,
    ]);
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

export function exportSalesCsv(summary: PeriodSummary, now: Date = new Date()): string {
  const parts = getJakartaParts(now);
  const stamp = parts
    ? `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`
    : 'export';
  const filename = `laporan-shiboss-${summary.period}-${stamp}.csv`;
  const csv = buildSalesCsv(summary);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
