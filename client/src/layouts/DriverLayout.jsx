import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Box, CssBaseline, AppBar, Toolbar, Typography, IconButton, Button } from '@mui/material';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import AltRouteIcon from '@mui/icons-material/AltRoute';
import AssignmentIcon from '@mui/icons-material/Assignment';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useAuth } from '../context/AuthContext.jsx';

// Форматирование имени водителя (сокращённый формат)
const formatDriverName = (fullName) => {
  if (!fullName) return '';
  const parts = fullName.split(' ');
  if (parts.length >= 3) {
    return `${parts[0]} ${parts[1].charAt(0)}.${parts[2].charAt(0)}.`;
  }
  return fullName;
};

export default function DriverLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navButtons = [
    { to: '/driver', label: 'Маршрутный лист', icon: <AltRouteIcon /> },
    { to: '/driver/tasks', label: 'Мои задания', icon: <AssignmentIcon /> },
    { to: '/driver/notifications', label: 'Уведомления', icon: <NotificationsIcon /> },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <CssBaseline />
      {/* Верхняя панель */}
      <AppBar
        position="static"
        elevation={0}
        sx={{
          backgroundColor: '#fff',
          borderBottom: '1px solid #e0e0e0',
          color: 'text.primary',
        }}
      >
        <Toolbar sx={{ px: 3, py: 1.5, justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {/* Логотип/иконка */}
            <Box
              sx={{
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Box
                component="img"
                src="/logo-clean-city.png"
                alt="ООО «Чистый Город»"
                sx={{ width: 32, height: 'auto' }}
              />
            </Box>
            {/* Название компании и имя водителя */}
            <Box sx={{ display: 'flex', flexDirection: 'column' }}>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 600,
                  fontSize: 16,
                  lineHeight: 1.2,
                  color: 'text.primary',
                }}
              >
                ООО «Чистый Город»
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontSize: 14,
                  lineHeight: 1.2,
                  color: 'text.secondary',
                  mt: 0.3,
                }}
              >
                {formatDriverName(user?.full_name || '')}
              </Typography>
            </Box>
          </Box>
          {/* Иконки справа */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconButton
              size="small"
              sx={{
                color: 'text.primary',
                '&:hover': {
                  backgroundColor: '#f5f5f5',
                },
              }}
            >
              <NotificationsNoneIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              onClick={logout}
              sx={{
                color: 'text.primary',
                border: '1px solid #e0e0e0',
                borderRadius: 1,
                '&:hover': {
                  backgroundColor: '#f5f5f5',
                },
              }}
            >
              <ExitToAppIcon fontSize="small" />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
      {/* Кнопки навигации */}
      <Box
        sx={{
          backgroundColor: '#fff',
          borderBottom: '1px solid #e0e0e0',
          px: 3,
          py: 1.5,
          display: 'flex',
          gap: 1,
        }}
      >
        {navButtons.map((btn) => {
          const isActive = location.pathname === btn.to || (btn.to === '/driver' && location.pathname === '/driver');
          return (
            <Button
              key={btn.to}
              component={NavLink}
              to={btn.to}
              startIcon={btn.icon}
              sx={{
                textTransform: 'none',
                fontSize: 14,
                fontWeight: 500,
                px: 2,
                py: 1,
                borderRadius: 1,
                backgroundColor: isActive ? '#000' : 'transparent',
                color: isActive ? '#fff' : 'text.primary',
                '&:hover': {
                  backgroundColor: isActive ? '#222' : '#f5f5f5',
                },
                '& .MuiSvgIcon-root': {
                  color: isActive ? '#fff' : 'text.secondary',
                },
              }}
            >
              {btn.label}
            </Button>
          );
        })}
      </Box>
      {/* Контент */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          backgroundColor: '#fafafa',
          minHeight: 'calc(100vh - 128px)',
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}

