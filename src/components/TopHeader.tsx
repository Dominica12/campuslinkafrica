import { useNavigate, useLocation } from 'react-router-dom';
import campuslinkLogo from '@/assets/campuslink-logo.png';
import NotificationBell from '@/components/NotificationBell';
import { useAuth } from '@/contexts/AuthContext';
import { Building2, FileText, BookOpen, Home } from 'lucide-react';

const navLinks = [
  { path: '/', label: 'Home', icon: Home },
  { path: '/listings', label: 'Listings', icon: Building2 },
  { path: '/past-questions', label: 'Past Questions', icon: FileText },
  { path: '/materials', label: 'Materials', icon: BookOpen },
];

const TopHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 glass-strong shadow-soft">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 transition-transform hover:scale-[1.02] active:scale-95"
        >
          <img src={campuslinkLogo} alt="CampusLink" className="h-9 w-auto drop-shadow-sm" />
          <span className="text-lg font-extrabold tracking-tight gradient-text hidden sm:inline">
            CampusLink
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map(({ path, label, icon: Icon }) => {
            const active = isActive(path);
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`relative flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all ${
                  active
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {active && (
                  <span className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <NotificationBell />
          ) : (
            <button
              onClick={() => navigate('/auth')}
              className="btn-shine rounded-full gradient-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-105 active:scale-95"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
