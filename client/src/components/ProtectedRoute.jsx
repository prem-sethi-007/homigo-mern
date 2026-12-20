import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-slate-500 text-sm">
        Loading...
      </div>
    );
  }

  // The login page returns the user to `from` afterwards.
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  return children;
}
