import { Navigate } from 'react-router-dom';
import { useAdmin } from '@/contexts/AdminContext';

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAdminAuthenticated, checkingAdmin } = useAdmin();
  if (checkingAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Verifying admin access…
      </div>
    );
  }
  if (!isAdminAuthenticated) return <Navigate to="/admin/login" replace />;
  return <>{children}</>;
}
