/** Sections an approved (non-super) Admin may open. Super Admin sees everything. */
export const ADMIN_ALLOWED_PATHS = [
  '/admin/listings', '/admin/pending-uploads', '/admin/rejected', '/admin/questions', '/admin/materials',
  '/admin/payments', '/admin/listing-payments', '/admin/exam-orders', '/admin/question-collections', '/admin/jamb-novel',
  '/admin/refunds', '/admin/withdrawals', '/admin/users', '/admin/reports', '/admin/reviews', '/admin/support',
];
export const SUPER_ONLY_PATHS = ['/admin', '/admin/analytics', '/admin/admin-accounts', '/admin/activity-log'];

export function canOpenAdminPath(path: string, isSuper: boolean): boolean {
  if (isSuper) return true;
  const clean = path.replace(/\/+$/, '') || '/admin';
  return ADMIN_ALLOWED_PATHS.some((p) => clean === p || clean.startsWith(p + '/'));
}

export type AdminAccountStatus = 'pending' | 'approved' | 'rejected' | 'deactivated' | 'deleted';
export function adminStatusMessage(status: AdminAccountStatus | null): string {
  switch (status) {
    case 'pending': return 'Your Admin account is awaiting approval from the CampusLink Super Admin.';
    case 'rejected': return 'Your Admin account registration was not approved.';
    case 'deactivated': return 'Your Admin account has been deactivated. Contact the Super Admin.';
    default: return 'This account does not have admin access.';
  }
}
