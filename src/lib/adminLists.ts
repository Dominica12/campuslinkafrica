export const ADMIN_PAGE_SIZE = 20;
export interface AdminFilterField<T> {
  key: string;
  label: string;
  get: (row: T) => unknown;
  options?: { value: string; label: string }[];
}
export interface AdminFilters { search: string; from: string; to: string; values: Record<string, string> }
export const emptyAdminFilters = (): AdminFilters => ({ search: '', from: '', to: '', values: {} });

export function filterAdminRows<T>(rows: T[], filters: AdminFilters, fields: AdminFilterField<T>[], search: (row: T) => unknown[], date?: (row: T) => string | null | undefined) {
  const query = filters.search.trim().toLocaleLowerCase();
  return rows.filter(row => {
    if (query && !search(row).some(value => String(value ?? '').replace(/<[^>]*>/g, ' ').toLocaleLowerCase().includes(query))) return false;
    if (fields.some(field => filters.values[field.key] && filters.values[field.key] !== 'all' && String(field.get(row) ?? '') !== filters.values[field.key])) return false;
    if (date && (filters.from || filters.to)) {
      const value = date(row);
      if (!value) return false;
      const time = new Date(value).getTime();
      if (!Number.isFinite(time)) return false;
      if (filters.from && time < new Date(`${filters.from}T00:00:00`).getTime()) return false;
      if (filters.to && time >= new Date(`${filters.to}T00:00:00`).getTime() + 86_400_000) return false;
    }
    return true;
  });
}

export function paginateAdminRows<T>(rows: T[], requestedPage: number) {
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, requestedPage));
  const offset = (page - 1) * ADMIN_PAGE_SIZE;
  return { items: rows.slice(offset, offset + ADMIN_PAGE_SIZE), total, pageCount, page, offset, start: total ? offset + 1 : 0, end: Math.min(offset + ADMIN_PAGE_SIZE, total) };
}

// Keep existing loaded-row filters/counts intact, without silently truncating at the API row limit.
export async function fetchAdminRows<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  const batchSize = 1000;
  for (let from = 0; ; from += batchSize) {
    const result = await query(from, from + batchSize - 1);
    if (result.error) return { data: null, error: result.error };
    rows.push(...(result.data ?? []));
    if (!result.data || result.data.length < batchSize) return { data: rows, error: null };
  }
}