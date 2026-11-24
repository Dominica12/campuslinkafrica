import { useState } from 'react';
import { emptyAdminFilters, filterAdminRows, paginateAdminRows, type AdminFilterField, type AdminFilters } from '@/lib/adminLists';

export function useAdminList<T>(rows: T[], config: { fields?: AdminFilterField<T>[]; search: (row: T) => unknown[]; date?: (row: T) => string | null | undefined; scope?: string }) {
  const [draft, setDraft] = useState<AdminFilters>(emptyAdminFilters);
  const [applied, setApplied] = useState<AdminFilters>(emptyAdminFilters);
  const [navigation, setNavigation] = useState({ scope: config.scope, page: 1 });
  const fields = config.fields ?? [];
  const filtered = filterAdminRows(rows, applied, fields, config.search, config.date);
  const result = paginateAdminRows(filtered, navigation.scope === config.scope ? navigation.page : 1);
  const setPage = (page: number) => setNavigation({ scope: config.scope, page });
  const apply = () => { setApplied({ ...draft, values: { ...draft.values } }); setPage(1); };
  const reset = () => { setDraft(emptyAdminFilters()); setApplied(emptyAdminFilters()); setPage(1); };
  const options = fields.map(field => ({ key: field.key, label: field.label, options: field.options ?? [...new Set(rows.map(row => String(field.get(row) ?? '')).filter(Boolean))].sort().map(value => ({ value, label: value.replace(/_/g, ' ') })) }));
  return { ...result, draft, setDraft, apply, reset, setPage, fields: options, hasDate: Boolean(config.date) };
}