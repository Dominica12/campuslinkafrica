import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

/**
 * Returns a function that runs `action` if the user is logged in.
 * Otherwise it shows a toast and redirects to /auth, remembering the intended path.
 */
export function useRequireAuth() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  return (action: () => void, returnTo?: string, reason?: string) => {
    if (isAuthenticated) {
      action();
      return;
    }
    toast({ title: 'Login or sign up to continue.' });
    navigate('/auth', { state: { from: returnTo ?? location.pathname + location.search, reason: reason ?? 'Create a free account or log in to continue with this action.' } });
  };
}
