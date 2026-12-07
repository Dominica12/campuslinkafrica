import { Navigate, useLocation } from 'react-router-dom';
import { useAdmin } from '@/contexts/AdminContext';
import { canOpenAdminPath } from '@/lib/adminAccess';
import Seo from '@/components/Seo';

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAdminAuthenticated, isSuperAdmin, checkingAdmin } = useAdmin();
  const { pathname } = useLocation();
  if (checkingAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Verifying admin access…
      </div>
    );
  }
  if (!isAdminAuthenticated) return <Navigate to="/admin/login" replace />;
  if (!canOpenAdminPath(pathname, isSuperAdmin)) return <Navigate to="/admin/listings" replace />;
  return <><Seo title="CampusLink Administration" description="Private CampusLink administration." path={pathname} robots="noindex,nofollow" />{children}</>;
}
