import { describe, it, expect } from 'vitest';
import { filterAdminRows, paginateAdminRows, emptyAdminFilters } from './adminLists';

const rows = Array.from({ length: 150 }, (_, i) => ({ id: i + 1, status: i % 2 ? 'pending' : 'approved' }));
describe('admin lists', () => {
  it('shows 20 records per page', () => {
    const p = paginateAdminRows(rows, 2);
    expect([p.start, p.end, p.total, p.pageCount]).toEqual([21, 40, 150, 8]);
  });
  it('filters before paginating', () => {
    const f = filterAdminRows(rows, { ...emptyAdminFilters(), values: { status: 'pending' } }, [{ key: 'status', label: 'S', get: r => r.status }], r => [r.id]);
    expect(paginateAdminRows(f, 1).pageCount).toBe(4);
  });
});
