import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';
import { adminStatusMessage, type AdminAccountStatus } from '@/lib/adminAccess';

interface AdminContextType {
  isAdminAuthenticated: boolean;
  isSuperAdmin: boolean;
  checkingAdmin: boolean;
  adminLogin: (email: string, password: string) => Promise<{ ok: boolean; error?: string; isSuper?: boolean }>;
  adminRegister: (username: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  adminLogout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType | null>(null);

// Server-enforced: the admin role row only exists for approved accounts, and is_super lives in a protected table.
async function readAccess(uid: string) {
  const [{ data: role }, { data: acc }] = await Promise.all([
    supabase.from('user_roles').select('role').eq('user_id', uid).eq('role', 'admin').maybeSingle(),
    supabase.from('admin_accounts').select('status,is_super').eq('user_id', uid).maybeSingle(),
  ]);
  const status = (acc?.status ?? null) as AdminAccountStatus | null;
  const isAdmin = !!role && (!acc || status === 'approved');
  return { isAdmin, isSuper: isAdmin && !!acc?.is_super, status };
}

export function AdminProvider({ children }: { children: ReactNode }) {
  const { session, login, logout, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuper, setIsSuper] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const verify = async () => {
      if (authLoading) { setChecking(true); return; }
      if (!session?.user) { setIsAdmin(false); setIsSuper(false); setChecking(false); return; }
      setChecking(true);
      const a = await readAccess(session.user.id);
      if (cancelled) return;
      setIsAdmin(a.isAdmin);
      setIsSuper(a.isSuper);
      setChecking(false);
    };
    verify();
    return () => { cancelled = true; };
  }, [session?.user?.id, authLoading]);

  const adminLogin = useCallback(async (email: string, password: string) => {
    const result = await login(email, password);
    if (!result.ok) return result;
    const { data: { user: u } } = await supabase.auth.getUser();
    if (!u) return { ok: false, error: 'Login failed' };
    const a = await readAccess(u.id);
    if (!a.isAdmin) {
      await supabase.auth.signOut();
      return { ok: false, error: adminStatusMessage(a.status) };
    }
    setIsAdmin(true);
    setIsSuper(a.isSuper);
    return { ok: true, isSuper: a.isSuper };
  }, [login]);

  const adminRegister = useCallback(async (username: string, email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/admin/login`,
        data: { name: username.trim(), username: username.trim(), admin_signup: 'true' },
      },
    });
    if (error) return { ok: false, error: error.message };
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    if (data.session) await supabase.auth.signOut();
    return { ok: true };
  }, []);

  const adminLogout = useCallback(async () => {
    setIsAdmin(false);
    setIsSuper(false);
    await logout();
  }, [logout]);

  return (
    <AdminContext.Provider value={{ isAdminAuthenticated: isAdmin, isSuperAdmin: isSuper, checkingAdmin: checking, adminLogin, adminRegister, adminLogout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
