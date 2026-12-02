import { useLocation, useNavigate } from 'react-router-dom';
import { CircleHelp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import NotificationBell from '@/components/NotificationBell';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';

const campuslinkLogoUrl = supabase.storage
  .from('listing-images')
  .getPublicUrl('branding/campuslink-transparent-logo.png').data.publicUrl;

const TopHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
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
          <Button
            variant="ghost"
            size="sm"
            aria-label="FAQ"
            title="FAQ"
            onClick={() => { if (location.pathname !== '/faq') navigate('/faq', { state: { faqReturnTo: location.pathname + location.search } }); }}
            className="px-2 text-header-foreground hover:bg-header-foreground/10 hover:text-header-foreground focus-visible:ring-header-foreground"
          >
            <CircleHelp className="h-5 w-5" />
            <span className="hidden sm:inline">FAQ</span>
          </Button>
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
