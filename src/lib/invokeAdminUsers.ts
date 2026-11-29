import { supabase } from '@/integrations/supabase/client';

/**
 * Calls the admin-users backend function with a fresh sign-in token.
 * An expired or revoked session is refreshed first; if that fails the admin
 * gets a clear "sign in again" message instead of a raw 401.
 */
export async function invokeAdminUsers(body: Record<string, unknown>) {
  let { data: { session } } = await supabase.auth.getSession();
  const expiresSoon = !session?.expires_at || session.expires_at * 1000 < Date.now() + 60_000;
  if (!session || expiresSoon) {
    const { data, error } = await supabase.auth.refreshSession();
    session = data.session;
    if (error || !session) throw new Error('Your session has expired. Please sign in again.');
  }
  const { data, error } = await supabase.functions.invoke('admin-users', {
    body,
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  const msg = (data as { error?: string } | null)?.error;
  if (error || msg) throw new Error(msg ?? error?.message ?? 'Request failed');
  return data;
}
