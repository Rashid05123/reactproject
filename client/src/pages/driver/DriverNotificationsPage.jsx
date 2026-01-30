import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent } from '@mui/material';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext.jsx';

export default function DriverNotificationsPage() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:4000/api/notifications/my', {
        headers: authHeaders,
      });
      // Получаем информацию об отправителях
      // Сначала получаем список всех пользователей для определения отправителей
      let usersMap = {};
      try {
        const usersResponse = await axios.get('http://localhost:4000/api/users', {
          headers: authHeaders,
        });
        const users = usersResponse.data.data || [];
        usersMap = users.reduce((acc, user) => {
          acc[user.id] = user;
          return acc;
        }, {});
      } catch (e) {
        console.error('Error fetching users:', e);
      }

      const notificationsWithSenders = (response.data || []).map((notif) => {
        let senderName = 'Система';
        if (notif.from_user_id) {
          const user = usersMap[notif.from_user_id];
          if (user) {
            if (user.role === 'admin') {
              senderName = 'Администратор';
            } else if (user.role === 'dispatcher') {
              senderName = 'Диспетчер';
            } else {
              senderName = user.full_name || user.email || 'Пользователь';
            }
          }
        }
        return {
          ...notif,
          senderName,
        };
      });
      // Сортируем по дате создания (новые сверху)
      notificationsWithSenders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setNotifications(notificationsWithSenders);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('ru-RU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <Box sx={{ px: 3, pt: 3 }}>
        <Typography variant="h5" sx={{ mb: 2, fontWeight: 600, fontSize: 24 }}>
          Уведомления
        </Typography>
        <Typography>Загрузка...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ px: 3, pt: 3 }}>
      <Typography variant="h5" sx={{ mb: 3, fontWeight: 600, fontSize: 24 }}>
        Уведомления
      </Typography>

      {notifications.length === 0 ? (
        <Typography sx={{ color: 'text.secondary' }}>Нет уведомлений</Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {notifications.map((notif) => (
            <Card
              key={notif.id}
              sx={{
                borderRadius: 0,
                boxShadow: 'none',
                backgroundColor: '#fff',
                border: '1px solid #e0e0e0',
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      backgroundColor: '#000',
                      mt: 1,
                      flexShrink: 0,
                    }}
                  />
                  <Box sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Typography variant="body2" sx={{ fontSize: 14, fontWeight: 500, color: 'text.primary' }}>
                        {notif.senderName}
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ fontSize: 14, color: 'text.primary', mb: 1 }}>
                      {notif.message}
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: 12, color: 'text.secondary' }}>
                      {formatDate(notif.created_at)}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
}

