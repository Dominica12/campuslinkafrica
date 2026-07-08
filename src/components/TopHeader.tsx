import { useNavigate } from 'react-router-dom';
import campuslinkLogo from '@/assets/campuslink-logo.png';
import NotificationBell from '@/components/NotificationBell';
import { useAuth } from '@/contexts/AuthContext';

const TopHeader = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 transition-opacity active:opacity-80"
        >
          <img src={campuslinkLogo} alt="CampusLink" className="h-8 w-auto" />
          <span className="text-base font-bold text-foreground">CampusLink</span>
        </button>
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <NotificationBell />
          ) : (
            <button
              onClick={() => navigate('/auth')}
              className="rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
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
