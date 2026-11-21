import { Home, Building2, FileText, BookOpen, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRequireAuth } from '@/hooks/useRequireAuth';
import { Button } from '@/components/ui/button';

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
    <nav aria-label="Main navigation" className="fixed bottom-0 left-0 right-0 z-50 border-t border-header-foreground/15 bg-header text-header-foreground safe-area-bottom">
      <div className="mx-auto flex max-w-lg items-center justify-around py-2">
        {tabs.map(({ path, icon: Icon, label, public: isPublic }) => {
          const isActive = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
          return (
            <Button
              variant="ghost"
              key={path}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => (isPublic ? navigate(path) : requireAuth(() => navigate(path), path))}
              className={`flex h-auto flex-col items-center gap-0.5 px-3 py-1.5 text-[11px] text-header-foreground hover:bg-header-foreground/10 hover:text-header-foreground focus-visible:ring-header-foreground [&_svg]:size-5 ${
                isActive ? 'bg-header-foreground/15 font-bold ring-1 ring-inset ring-header-foreground/30' : 'font-medium'
              }`}
            >
              <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5px]' : ''}`} />
              <span>{label}</span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
