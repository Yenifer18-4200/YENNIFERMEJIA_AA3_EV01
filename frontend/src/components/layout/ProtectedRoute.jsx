/**
 * Route guard. Redirects to the login page when nobody is authenticated and,
 * when "adminOnly" is set, sends customers back to the dashboard.
 */
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ProtectedRoute({ adminOnly = false }) {
  const { user, isAdmin } = useAuth();
  const location = useLocation();

  if (!user) {
    // "from" lets the login page return the user to the page they wanted to open.
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}
