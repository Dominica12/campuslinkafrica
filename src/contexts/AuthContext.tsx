import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export interface AuthUser {
  name: string;
  email: string;
  phone: string;
  school?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  signup: (data: AuthUser & { password: string }) => { ok: boolean; error?: string };
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);
const STORAGE_KEY = 'campuslink_user';
const USERS_KEY = 'campuslink_users';

interface StoredUser extends AuthUser { password: string }

function loadUsers(): StoredUser[] {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch { return []; }
}
function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  });

  const persist = (u: AuthUser | null) => {
    if (u) localStorage.setItem(STORAGE_KEY, JSON.stringify(u));
    else localStorage.removeItem(STORAGE_KEY);
    setUser(u);
  };

  const signup: AuthContextType['signup'] = useCallback((data) => {
    const users = loadUsers();
    if (users.find(u => u.email.toLowerCase() === data.email.toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists' };
    }
    if (users.find(u => u.phone === data.phone)) {
      return { ok: false, error: 'An account with this phone number already exists' };
    }
    users.push(data);
    saveUsers(users);
    const { password, ...publicUser } = data;
    persist(publicUser);
    return { ok: true };
  }, []);

  const login: AuthContextType['login'] = useCallback((identifier, password) => {
    const id = identifier.trim().toLowerCase();
    const users = loadUsers();
    const found = users.find(
      u => u.email.toLowerCase() === id || u.phone.replace(/\s/g, '') === identifier.replace(/\s/g, '')
    );
    if (!found || found.password !== password) {
      return { ok: false, error: 'Invalid credentials. Please check your email/phone and password.' };
    }
    const { password: _, ...publicUser } = found;
    persist(publicUser);
    return { ok: true };
  }, []);

  const logout = useCallback(() => persist(null), []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
