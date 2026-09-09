import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'campuslink-theme';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

function readStoredTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [theme, setThemeState] = useState<Theme>(readStoredTheme);
  const syncedForUser = useRef<string | null>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);


  // Sync with the account preference exactly once per signed-in user.
  // The locally chosen theme always wins so token refreshes or re-renders
  // can never flip the app back to light mode.
  useEffect(() => {
    if (!user?.id) { syncedForUser.current = null; return; }
    if (syncedForUser.current === user.id) return;
    syncedForUser.current = user.id;

    let cancelled = false;
    (async () => {
      const localChoice = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (localChoice === 'dark' || localChoice === 'light') {
        // Device preference is authoritative — push it to the account.
        await supabase.from('profiles').update({ theme: localChoice } as never).eq('id', user.id);
        return;
      }
      const { data } = await supabase
        .from('profiles')
        .select('theme')
        .eq('id', user.id)
        .maybeSingle();
      const remote = (data as { theme?: string } | null)?.theme;
      if (!cancelled && (remote === 'dark' || remote === 'light')) {
        try { window.localStorage.setItem(STORAGE_KEY, remote); } catch { /* ignore */ }
        setThemeState(remote);
      }

    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* ignore */ }
    if (user) {
      void supabase.from('profiles').update({ theme: next } as never).eq('id', user.id);
    }
  };


  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
