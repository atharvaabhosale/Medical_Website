import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PageLoading } from '@/components/layout/PageLoading';
import { useAuth } from '@/context/AuthContext';

/**
 * Guards every /admin route except /admin/login.
 * Access is granted only when Supabase reports an active session.
 * Database access is still limited by Supabase Row Level Security.
 */
export function ProtectedRoute() {
  const { session, loading, configured } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoading fullScreen label="Checking your session…" />;
  }

  if (!configured || !session) {
    // Remember the page the admin wanted, so login can send them back.
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/admin/login" replace state={{ from }} />;
  }

  return <Outlet />;
}
