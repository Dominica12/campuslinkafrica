import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import NotificationBell from '@/components/NotificationBell';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

const campuslinkLogoUrl = supabase.storage
  .from('listing-images')
  .getPublicUrl('branding/campuslink-transparent-logo.png').data.publicUrl;

const TopHeader = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-header-foreground/15 bg-header text-header-foreground">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6">
        <Button
          variant="ghost"
          onClick={() => navigate('/')}
          aria-label="CampusLink home"
          className="h-auto shrink-0 p-0 hover:bg-transparent focus-visible:ring-header-foreground active:opacity-80"
        >
          <img src={campuslinkLogoUrl} alt="CampusLink" className="h-10 w-auto object-contain sm:h-12" />
        </Button>
        <div className="flex shrink-0 items-center gap-2">
          {isAuthenticated ? (
            <NotificationBell className="text-header-foreground hover:bg-header-foreground/10 focus-visible:ring-header-foreground" />
          ) : (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/auth')}
              className="rounded-full text-xs font-semibold"
            >
              Login
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopHeader;
