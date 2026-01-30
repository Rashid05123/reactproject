import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ roles }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <div>Загрузка...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    // Если роль не подходит — отправляем на свой дашборд
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'dispatcher') return <Navigate to="/dispatcher" replace />;
    if (user.role === 'driver') return <Navigate to="/driver" replace />;
  }

  return <Outlet />;
}





