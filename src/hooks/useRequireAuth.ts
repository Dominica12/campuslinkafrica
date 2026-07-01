import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

/**
 * Returns a function that runs `action` if the user is logged in.
 * Otherwise it shows a toast and redirects to /auth, remembering the intended path.
 */
export function useRequireAuth() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  return (action: () => void, returnTo?: string) => {
    if (isAuthenticated) {
      action();
      return;
    }
    toast({ title: 'Please Login or Sign Up to continue.' });
    navigate('/auth', { state: { from: returnTo ?? window.location.pathname } });
  };
}
