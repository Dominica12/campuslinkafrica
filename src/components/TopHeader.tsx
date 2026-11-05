import { useLocation, useNavigate } from 'react-router-dom';
import { Building2, BookOpen, FileText, Home, User } from 'lucide-react';
import campuslinkLogo from '@/assets/campuslink-logo.png';
import NotificationBell from '@/components/NotificationBell';
import { useAuth } from '@/contexts/AuthContext';
import { useRequireAuth } from '@/hooks/useRequireAuth';

// Mirrors the mobile bottom-nav destinations so nothing new is introduced.
const desktopLinks = [
  { path: '/', label: 'Home', icon: Home, public: true },
  { path: '/listings', label: 'Listings', icon: Building2, public: false },
  { path: '/past-questions', label: 'Past Questions', icon: FileText, public: false },
  { path: '/materials', label: 'Materials', icon: BookOpen, public: false },
  { path: '/profile', label: 'Profile', icon: User, public: false },
];

const TopHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const requireAuth = useRequireAuth();
  const { isAuthenticated } = useAuth();

  const isActive = (path: string) =>
    location.pathname === path || (path !== '/' && location.pathname.startsWith(path));

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <button
          onClick={() => navigate('/')}
          className="flex shrink-0 items-center gap-2 transition-opacity active:opacity-80"
        >
          <img src={campuslinkLogo} alt="CampusLink" className="h-9 w-auto" />
          <span className="text-lg font-bold text-foreground">CampusLink</span>
        </button>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {desktopLinks.map(({ path, label, icon: Icon, public: isPublic }) => (
            <button
              key={path}
              onClick={() => (isPublic ? navigate(path) : requireAuth(() => navigate(path), path))}
              className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors ${
                isActive(path)
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated ? (
            <NotificationBell />
          ) : (
            <button
              onClick={() => navigate('/auth')}
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              Login
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
