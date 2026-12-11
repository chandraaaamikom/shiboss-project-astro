import type { SupabaseClient } from '@supabase/supabase-js';

export interface DiningTableRow {
  id: string;
  code: string;
  label: string;
  is_active: boolean;
}

export interface DiningTable {
  id: string;
  code: string;
  label: string;
  /** Value stored in orders.table_number, e.g. "08". */
  number: string;
}

/**
 * Reads the table number out of `dining_tables`, so the number the customer
 * picks always matches the configuration in the database ("meja-08" -> "08").
 * Numbers are zero padded to two digits, the format already used by orders.
 */
export function tableNumberFromRow(code: string, label: string): string | null {
  const match = /(\d{1,3})\D*$/.exec(code ?? '') ?? /(\d{1,3})/.exec(label ?? '');
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isInteger(value) || value < 1 || value > 999) return null;
  return String(value).padStart(2, '0');
}

/**
 * Normalizes a table number from a QR link (`/menu?table=8` or `?table=08`)
 * into the zero-padded value stored in orders, or "" when it is not a number.
 */
export function normalizeTableNumber(value: string | null | undefined): string {
  const trimmed = (value ?? '').trim();
  if (!/^\d{1,3}$/.test(trimmed)) return '';
  const number = Number(trimmed);
  if (!Number.isInteger(number) || number < 1 || number > 999) return '';
  return String(number).padStart(2, '0');
}

export function mapDiningTable(row: DiningTableRow): DiningTable | null {
  if (!row || typeof row.id !== 'string') return null;
  const number = tableNumberFromRow(row.code ?? '', row.label ?? '');
  if (!number) return null;
  return {
    id: row.id,
    code: row.code,
    label: row.label || `Meja #${number.padStart(2, '0')}`,
    number,
  };
}

/** Active tables configured in `dining_tables`, ordered by code. */
export async function loadActiveDiningTables(client: SupabaseClient): Promise<DiningTable[]> {
  const { data, error } = await client
    .from('dining_tables')
    .select('id, code, label, is_active')
    .eq('is_active', true)
    .order('code');
  if (error) throw error;
  const seen = new Set<string>();
  return (data ?? [])
    .map((row) => mapDiningTable(row as DiningTableRow))
    .filter((table): table is DiningTable => {
      if (!table || seen.has(table.number)) return false;
      seen.add(table.number);
      return true;
    });
}
