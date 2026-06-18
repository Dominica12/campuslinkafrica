import { useNavigate } from 'react-router-dom';
import campuslinkLogo from '@/assets/campuslink-logo.png';
import NotificationBell from '@/components/NotificationBell';

const TopHeader = () => {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 transition-opacity active:opacity-80"
        >
          <img src={campuslinkLogo} alt="CampusLink" className="h-8 w-auto" />
        </button>
        <NotificationBell />
      </div>
    </header>
  );
};

export default TopHeader;
