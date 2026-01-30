import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import LoginPage from './pages/LoginPage.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ClientsPage from './pages/admin/ClientsPage.jsx';
import RoutesPage from './pages/admin/RoutesPage.jsx';
import NotificationsPage from './pages/admin/NotificationsPage.jsx';
import UsersPage from './pages/admin/UsersPage.jsx';
import RequestsPage from './pages/admin/RequestsPage.jsx';
import WasteTypesPage from './pages/admin/WasteTypesPage.jsx';
import VehiclesPage from './pages/admin/VehiclesPage.jsx';
import DriversPage from './pages/admin/DriversPage.jsx';
import PaymentsPage from './pages/admin/PaymentsPage.jsx';
import ReportsPage from './pages/admin/ReportsPage.jsx';
import StubPage from './pages/admin/StubPage.jsx';
import DriverDashboard from './pages/driver/DriverDashboard.jsx';
import DriverTasksPage from './pages/driver/DriverTasksPage.jsx';
import DriverNotificationsPage from './pages/driver/DriverNotificationsPage.jsx';
import DriverLayout from './layouts/DriverLayout.jsx';
import DispatcherLayout from './layouts/DispatcherLayout.jsx';
import DispatcherRequestsPage from './pages/dispatcher/DispatcherRequestsPage.jsx';
import DispatcherRoutesPage from './pages/dispatcher/DispatcherRoutesPage.jsx';
import DispatcherPerformanceControlPage from './pages/dispatcher/DispatcherPerformanceControlPage.jsx';

function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'dispatcher') return <Navigate to="/dispatcher" replace />;
  if (user.role === 'driver') return <Navigate to="/driver" replace />;
  return <Navigate to="/login" replace />;
}

const theme = createTheme({
  palette: {
    mode: 'light',
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<RoleRedirect />} />
            </Route>

            {/* Admin */}
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Navigate to="clients" replace />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="clients" element={<ClientsPage />} />
                <Route path="requests" element={<RequestsPage />} />
                <Route path="waste-types" element={<WasteTypesPage />} />
                <Route path="vehicles" element={<VehiclesPage />} />
                <Route path="drivers" element={<DriversPage />} />
                <Route path="routes" element={<RoutesPage />} />
                <Route path="payments" element={<PaymentsPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>
            </Route>

            {/* Dispatcher */}
            <Route element={<ProtectedRoute roles={['dispatcher']} />}>
              <Route path="/dispatcher" element={<DispatcherLayout />}>
                <Route index element={<Navigate to="requests" replace />} />
                <Route path="requests" element={<DispatcherRequestsPage />} />
                <Route path="routes" element={<DispatcherRoutesPage />} />
                <Route path="control" element={<DispatcherPerformanceControlPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>
            </Route>
            <Route element={<ProtectedRoute roles={['driver']} />}>
              <Route path="/driver" element={<DriverLayout />}>
                <Route index element={<DriverDashboard />} />
                <Route path="tasks" element={<DriverTasksPage />} />
                <Route path="notifications" element={<DriverNotificationsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
