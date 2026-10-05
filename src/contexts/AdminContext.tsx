import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';

interface AdminContextType {
  isAdminAuthenticated: boolean;
  checkingAdmin: boolean;
  adminLogin: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  adminLogout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const { session, user, login, logout, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const verify = async () => {
      if (authLoading) { setChecking(true); return; }
      if (!session?.user) { setIsAdmin(false); setChecking(false); return; }
      setChecking(true);
      // Server-enforced check via RLS-protected user_roles table
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', session.user.id)
        .eq('role', 'admin')
        .maybeSingle();
      if (cancelled) return;
      setIsAdmin(!error && !!data);
      setChecking(false);
    };
    verify();
    return () => { cancelled = true; };
  }, [session?.user?.id, authLoading]);

  const adminLogin = useCallback(async (email: string, password: string) => {
    const result = await login(email, password);
    if (!result.ok) return result;
    // After login, verify the user actually has admin role server-side
    const { data: { user: u } } = await supabase.auth.getUser();
    if (!u) return { ok: false, error: 'Login failed' };
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', u.id)
      .eq('role', 'admin')
      .maybeSingle();
    if (!data) {
      await supabase.auth.signOut();
      return { ok: false, error: 'This account does not have admin access.' };
    }
    setIsAdmin(true);
    return { ok: true };
  }, [login]);

  const adminLogout = useCallback(async () => {
    setIsAdmin(false);
    await logout();
  }, [logout]);

  return (
    <AdminContext.Provider value={{ isAdminAuthenticated: isAdmin, checkingAdmin: checking, adminLogin, adminLogout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
