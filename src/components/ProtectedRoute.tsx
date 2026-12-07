import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Seo from '@/components/Seo';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location.pathname + location.search, reason: 'This area contains your personal CampusLink account information. Log in or create an account to continue.' }} />;
  }
  return <><Seo title="My CampusLink Account" description="Private CampusLink account area." path={location.pathname + location.search} robots="noindex,nofollow" />{children}</>;
}
