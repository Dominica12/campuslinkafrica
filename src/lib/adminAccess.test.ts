import { describe, it, expect } from 'vitest';
import { canOpenAdminPath, ADMIN_ALLOWED_PATHS } from './adminAccess';

describe('admin section access', () => {
  it('Admin gets exactly the 16 permitted sections', () => {
    expect(ADMIN_ALLOWED_PATHS).toHaveLength(16);
    expect(canOpenAdminPath('/admin/support', false)).toBe(true);
    expect(canOpenAdminPath('/admin/question-collections/abc/questions', false)).toBe(true);
    expect(canOpenAdminPath('/admin/jamb-novel/abc/questions', false)).toBe(true);
  });
  it('Admin cannot open Dashboard, Analytics, Admin Accounts or Activity Log', () => {
    for (const p of ['/admin', '/admin/', '/admin/analytics', '/admin/admin-accounts', '/admin/activity-log']) {
      expect(canOpenAdminPath(p, false)).toBe(false);
    }
  });
  it('Super Admin can open everything', () => {
    expect(canOpenAdminPath('/admin/analytics', true)).toBe(true);
    expect(canOpenAdminPath('/admin/activity-log', true)).toBe(true);
  });
});
