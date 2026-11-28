import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Role-based route guard. The backend ALSO checks the role on every request;
// this only keeps the wrong person from seeing the wrong screen.
export default function RequireRole({ role }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user.role !== role) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/conductor'} replace />
  }
  return <Outlet />
}
