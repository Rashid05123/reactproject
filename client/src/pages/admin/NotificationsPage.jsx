import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext.jsx';

export default function NotificationsPage() {
  const { token } = useAuth();
  const [recipient, setRecipient] = useState(null);
  const [message, setMessage] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const authHeaders = { Authorization: `Bearer ${token}` };

  // Загружаем список пользователей
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await axios.get('http://localhost:4000/api/users', {
          headers: authHeaders,
        });
        setUsers(response.data.data || []);
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };
    if (token) {
      fetchUsers();
    }
  }, [token]);

  // Загружаем историю уведомлений
  const fetchNotifications = async () => {
    try {
      const response = await axios.get('http://localhost:4000/api/notifications', {
        params: { page: 1, pageSize: 100 },
        headers: authHeaders,
      });
      // Получаем полную информацию о получателях
      const notificationsWithRecipients = (response.data.data || []).map((notif) => {
        let recipientName = '';
        if (notif.to_user_id) {
          // Находим пользователя по ID
          const user = users.find((u) => u.id === notif.to_user_id);
          recipientName = user ? user.full_name || user.email : `Пользователь #${notif.to_user_id}`;
        } else if (notif.to_role) {
          const roleNames = {
            admin: 'Все администраторы',
            dispatcher: 'Все диспетчеры',
            driver: 'Все водители',
          };
          recipientName = roleNames[notif.to_role] || notif.to_role;
        }
        return {
          ...notif,
          recipientName,
        };
      });
      setNotifications(notificationsWithRecipients);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    if (token && users.length > 0) {
      fetchNotifications();
    }
  }, [token, users]);

  const handleSend = async () => {
    if (!recipient || !message.trim()) {
      alert('Пожалуйста, выберите получателя и введите текст сообщения');
      return;
    }

    setLoading(true);
    try {
      // Парсим recipient: может быть "user:ID" или "role:role_name"
      const [type, value] = recipient.split(':');
      const payload = {
        message: message.trim(),
      };

      if (type === 'user') {
        const userId = parseInt(value, 10);
        if (isNaN(userId)) {
          throw new Error('Неверный ID пользователя');
        }
        payload.to_user_id = userId;
        // Не отправляем to_role, если указан пользователь
      } else if (type === 'role') {
        payload.to_role = value;
        // Не отправляем to_user_id, если указана роль
      } else {
        throw new Error('Неверный формат получателя');
      }

      console.log('Sending notification payload:', payload);
      
      await axios.post('http://localhost:4000/api/notifications/send', payload, {
        headers: authHeaders,
      });

      // Очищаем форму
      setRecipient(null);
      setMessage('');

      // Обновляем список уведомлений
      await fetchNotifications();
    } catch (error) {
      console.error('Error sending notification:', error);
      const errorMessage =
        error.response?.data?.message || error.message || 'Ошибка при отправке уведомления';
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Форматируем дату и время
  const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('ru-RU', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Получаем опции для выпадающего списка получателей
  const recipientOptions = [
    { value: 'role:admin', label: 'Все администраторы' },
    { value: 'role:dispatcher', label: 'Все диспетчеры' },
    { value: 'role:driver', label: 'Все водители' },
    ...users.map((user) => ({
      value: `user:${user.id}`,
      label: user.full_name || user.email,
    })),
  ];

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Отправить уведомление */}
      <Card
        sx={{
          borderRadius: 2,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          backgroundColor: '#fff',
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, fontSize: 18 }}>
            Отправить уведомление
          </Typography>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ mb: 1.5, fontWeight: 500, fontSize: 14 }}>
              Получатель
            </Typography>
            <TextField
              select
              fullWidth
              value={recipient || ''}
              onChange={(e) => setRecipient(e.target.value || null)}
              SelectProps={{
                displayEmpty: true,
                renderValue: (selected) => {
                  if (!selected || selected === '') {
                    return <span style={{ color: '#999' }}>Выберите получателя</span>;
                  }
                  const option = recipientOptions.find((opt) => opt.value === selected);
                  return option ? option.label : selected;
                },
              }}
              size="small"
              sx={{
                '& .MuiOutlinedInput-root': {
                  backgroundColor: '#fafafa',
                  '& fieldset': {
                    borderColor: '#e0e0e0',
                  },
                },
              }}
            >
              <MenuItem value="" disabled>
                <em>Выберите получателя</em>
              </MenuItem>
              {recipientOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ mb: 1.5, fontWeight: 500, fontSize: 14 }}>
              Текст сообщения
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Введите текст уведомления..."
              sx={{
                '& .MuiOutlinedInput-root': {
                  backgroundColor: '#fafafa',
                  '& fieldset': {
                    borderColor: '#e0e0e0',
                  },
                },
              }}
            />
          </Box>

          <Button
            variant="contained"
            startIcon={<NotificationsIcon />}
            onClick={handleSend}
            disabled={!recipient || !message.trim() || loading}
            sx={{
              bgcolor: '#000',
              color: '#fff',
              textTransform: 'none',
              fontSize: 14,
              fontWeight: 500,
              py: 1.5,
              px: 3,
              '&:hover': {
                bgcolor: '#222',
              },
              '&:disabled': {
                bgcolor: '#ccc',
                color: '#999',
              },
            }}
          >
            Отправить
          </Button>
        </CardContent>
      </Card>

      {/* История уведомлений */}
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, fontSize: 18 }}>
          История уведомлений
        </Typography>
        <Card
          sx={{
            borderRadius: 2,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            backgroundColor: '#fff',
          }}
        >
          <CardContent sx={{ p: 3 }}>
            {notifications.length === 0 ? (
              <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 4 }}>
                Нет уведомлений
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {notifications.map((notif) => (
                  <Box
                    key={notif.id}
                    sx={{
                      borderBottom: '1px solid #e0e0e0',
                      pb: 2,
                      '&:last-child': {
                        borderBottom: 'none',
                        pb: 0,
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        mb: 1,
                      }}
                    >
                      <Typography variant="body1" sx={{ fontWeight: 500, fontSize: 14 }}>
                        {notif.recipientName || 'Неизвестный получатель'}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 13 }}>
                        {formatDateTime(notif.sent_at)}
                      </Typography>
                    </Box>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 14 }}>
                      {notif.message}
                    </Typography>
                  </Box>
                ))}
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
