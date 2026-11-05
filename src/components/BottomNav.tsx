import { Home, Building2, FileText, BookOpen, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRequireAuth } from '@/hooks/useRequireAuth';

const tabs = [
  { path: '/', icon: Home, label: 'Home', public: true },
  { path: '/listings', icon: Building2, label: 'Listings', public: false },
  { path: '/past-questions', icon: FileText, label: 'PQ', public: false },
  { path: '/materials', icon: BookOpen, label: 'Materials', public: false },
  { path: '/profile', icon: User, label: 'Profile', public: false },
];

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();

  if (location.pathname.startsWith('/auth') || location.pathname.startsWith('/admin')) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-md safe-area-bottom md:hidden">
      <div className="mx-auto flex max-w-lg items-center justify-around py-2">
        {tabs.map(({ path, icon: Icon, label, public: isPublic }) => {
          const isActive = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
          return (
            <button
              key={path}
              onClick={() => (isPublic ? navigate(path) : requireAuth(() => navigate(path), path))}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5px]' : ''}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
