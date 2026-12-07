import { safeReturnTo } from '@/lib/seo';

export interface AuthLocationState {
  from?: string;
  reason?: string;
}

export function intendedDestination(state: unknown, search = '') {
  const from = (state as AuthLocationState | null)?.from;
  const queryValue = new URLSearchParams(search).get('returnTo');
  return safeReturnTo(from || queryValue || '/');
}

export function authReason(state: unknown) {
  const reason = (state as AuthLocationState | null)?.reason;
  return typeof reason === 'string' && reason.trim() ? reason : 'Log in or create a free account to continue with this action.';
}
