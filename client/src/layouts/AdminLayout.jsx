import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Box, CssBaseline, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, Typography, Button } from '@mui/material';
import PeopleIcon from '@mui/icons-material/People';
import BusinessIcon from '@mui/icons-material/Business';
import AssignmentIcon from '@mui/icons-material/Assignment';
import DeleteIcon from '@mui/icons-material/Delete';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import PersonIcon from '@mui/icons-material/Person';
import AltRouteIcon from '@mui/icons-material/AltRoute';
import PaymentsIcon from '@mui/icons-material/Payments';
import AssessmentIcon from '@mui/icons-material/Assessment';
import NotificationsIcon from '@mui/icons-material/Notifications';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../context/AuthContext.jsx';

const drawerWidth = 250;

// Используем относительные пути, чтобы вложенный роутинг работал корректно
const links = [
  { to: 'users', label: 'Пользователи', icon: <PeopleIcon fontSize="small" /> },
  { to: 'clients', label: 'Клиенты', icon: <BusinessIcon fontSize="small" /> },
  { to: 'requests', label: 'Заявки', icon: <AssignmentIcon fontSize="small" /> },
  { to: 'waste-types', label: 'Типы отходов', icon: <DeleteIcon fontSize="small" /> },
  { to: 'vehicles', label: 'Транспорт', icon: <LocalShippingIcon fontSize="small" /> },
  { to: 'drivers', label: 'Водители', icon: <PersonIcon fontSize="small" /> },
  { to: 'routes', label: 'Маршруты', icon: <AltRouteIcon fontSize="small" /> },
  { to: 'payments', label: 'Платежи', icon: <PaymentsIcon fontSize="small" /> },
  { to: 'reports', label: 'Отчёты', icon: <AssessmentIcon fontSize="small" /> },
  { to: 'notifications', label: 'Уведомления', icon: <NotificationsIcon fontSize="small" /> },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleNotificationsClick = () => {
    navigate('/admin/notifications');
  };

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar
        sx={{
          px: 2,
          py: 3,
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 1,
          borderBottom: '1px solid #e0e0e0',
        }}
      >
        <Box
          component="img"
          src="/logo-clean-city.png"
          alt="ООО «Чистый Город»"
          sx={{ width: 48, height: 'auto' }}
        />
        <Typography variant="subtitle2" sx={{ fontWeight: 600, mt: 0.5 }}>
          ООО «Чистый Город»
        </Typography>
      </Toolbar>
      <List sx={{ flexGrow: 1, pt: 0 }}>
        {links.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            sx={{
              py: 1.2,
              mx: 1,
              borderRadius: 1,
              '&.active': {
                backgroundColor: '#000',
                border: '1px solid #fff',
                '& .MuiListItemIcon-root, & .MuiListItemText-primary': {
                  color: '#fff',
                },
              },
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 32,
                color: (theme) => (theme.palette.mode === 'dark' ? 'text.secondary' : 'text.secondary'),
              }}
            >
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14 }} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />
      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
            borderRight: '1px solid #e0e0e0',
          },
        }}
      >
        {drawer}
      </Drawer>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          ml: 0,
          pt: { xs: 2, sm: 3 },
          pr: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 3 },
          pl: 0,
          minHeight: '100vh',
          backgroundColor: '#fafafa',
          width: { xs: '100%', sm: `calc(100% - ${drawerWidth}px)` },
          overflowX: 'auto',
        }}
      >
        {/* Заголовок панели администратора над контентом, выровнен по правой части (после сайдбара) */}
        <Box
          sx={{
            mb: 3,
            px: { xs: 2, sm: 3 },
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            gap: { xs: 2, sm: 0 },
            borderBottom: '1px solid #e0e0e0',
            pb: 1.5,
          }}
        >
          <Typography
            variant="h6"
            sx={{
              fontWeight: 600,
              fontSize: { xs: 18, sm: 20 },
            }}
          >
            Панель администратора
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, flexWrap: 'wrap' }}>
            <NotificationsNoneIcon
              sx={{ cursor: 'pointer', fontSize: { xs: 20, sm: 24 } }}
              onClick={handleNotificationsClick}
            />
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: 12, sm: 14 } }}>
              Администратор
            </Typography>
            <Button
              size="small"
              variant="outlined"
              onClick={logout}
              sx={{
                textTransform: 'none',
                color: 'text.primary',
                borderColor: '#d0d0d0',
                borderRadius: 999,
                minWidth: 'auto',
                px: { xs: 1.2, sm: 1.4 },
                py: 0.3,
                fontSize: { xs: 12, sm: 13 },
                '&:hover': {
                  borderColor: '#b0b0b0',
                  backgroundColor: '#fafafa',
                },
              }}
              startIcon={<LogoutIcon fontSize="small" />}
            >
              Выйти
            </Button>
          </Box>
        </Box>

        <Box sx={{ px: { xs: 2, sm: 3 }, width: '100%', overflowX: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

