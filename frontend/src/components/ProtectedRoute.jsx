import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function ProtectedRoute({ children, role }) {
  const { token, user } = useAuth();
  const location = useLocation();
  if (!token) return <Navigate to="/" replace state={{ from: location }} />;
  if (role && !(Array.isArray(role) ? role.includes(user?.role) : user?.role === role)) return <Navigate to={['admin', 'agent'].includes(user?.role) ? '/agent' : '/my-parcels'} replace />;
  return children;
}
