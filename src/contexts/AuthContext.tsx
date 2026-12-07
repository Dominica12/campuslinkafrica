import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  school?: string;
}

interface SignupInput {
  name: string;
  email: string;
  phone: string;
  school?: string;
  password: string;
  returnTo?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  session: Session | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signup: (data: SignupInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function buildAuthUser(supaUser: User | null, profile?: { name?: string | null; phone?: string | null; school?: string | null } | null): AuthUser | null {
  if (!supaUser) return null;
  const meta = (supaUser.user_metadata || {}) as Record<string, string | undefined>;
  return {
    id: supaUser.id,
    email: supaUser.email || '',
    name: profile?.name || meta.name || (supaUser.email ? supaUser.email.split('@')[0] : ''),
    phone: profile?.phone || meta.phone || supaUser.phone || '',
    school: profile?.school || meta.school || undefined,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const hydrateProfile = useCallback(async (supaUser: User | null) => {
    if (!supaUser) { setUser(null); return; }
    // Set immediate fallback synchronously
    setUser(buildAuthUser(supaUser));
    // Fetch profile asynchronously (don't block auth state)
    setTimeout(async () => {
      const { data } = await supabase
        .from('profiles')
        .select('name, phone, school')
        .eq('id', supaUser.id)
        .maybeSingle();
      setUser(buildAuthUser(supaUser, data));
    }, 0);
  }, []);

  useEffect(() => {
    // Set up listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      hydrateProfile(newSession?.user ?? null);
    });

    // Then check for existing session
    supabase.auth.getSession().then(({ data: { session: existing } }) => {
      setSession(existing);
      hydrateProfile(existing?.user ?? null).finally(() => setLoading(false));
      if (!existing) setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [hydrateProfile]);

  const signup: AuthContextType['signup'] = useCallback(async (data) => {
    const returnTo = data.returnTo?.startsWith('/') && !data.returnTo.startsWith('//') ? data.returnTo : '/';
    const redirectUrl = `${window.location.origin}/auth?returnTo=${encodeURIComponent(returnTo)}`;
    const { error } = await supabase.auth.signUp({
      email: data.email.trim(),
      password: data.password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          name: data.name.trim(),
          phone: data.phone.trim(),
          school: data.school || '',
        },
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const login: AuthContextType['login'] = useCallback(async (identifier, password) => {
    const id = identifier.trim();
    // Only email login is supported by Supabase Auth out of the box here
    const { error } = await supabase.auth.signInWithPassword({ email: id, password });
    if (error) return { ok: false, error: 'Invalid credentials. Please check your email and password.' };
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, isAuthenticated: !!session, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
