import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Spinner from '../components/ui/Spinner';

/**
 * Wraps routes that require authentication. Waits for the initial
 * session-restore check (isLoading) before deciding whether to redirect,
 * so a logged-in user never gets bounced to /login on page refresh.
 *
 * Preserves the attempted location in state so LoginPage can redirect
 * back after a successful login.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <Spinner fullScreen label="Checking your session" />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
