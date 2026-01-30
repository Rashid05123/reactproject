import { useEffect, useState } from 'react';
import { Box, Typography, Card, CardContent, LinearProgress } from '@mui/material';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext.jsx';

export default function DriverTasksPage() {
  const { token } = useAuth();
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(false);

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchRoutes = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/driver/all-routes', {
        headers: authHeaders,
      });
      console.log('Routes response:', res.data);
      setRoutes(res.data || []);
    } catch (e) {
      console.error('Error fetching routes:', e);
      console.error('Error response:', e.response?.data);
      setRoutes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchRoutes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const getStatusText = (status) => {
    if (status === 'completed') return 'Завершён';
    if (status === 'in_progress') return 'В работе';
    return 'Запланирован';
  };

  const getStatusColor = (status) => {
    if (status === 'completed') return '#4caf50';
    if (status === 'in_progress') return '#2196f3';
    return '#757575';
  };

  if (loading) {
    return (
      <Box sx={{ px: 3, pt: 3 }}>
        <Typography variant="h5" sx={{ mb: 2, fontWeight: 600, fontSize: 24 }}>
          Мои задания
        </Typography>
        <Typography>Загрузка...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ px: 3, pt: 3 }}>
      <Typography variant="h5" sx={{ mb: 3, fontWeight: 600, fontSize: 24 }}>
        Мои задания
      </Typography>

      {routes.length === 0 ? (
        <Typography>Нет заданий</Typography>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {routes.map((route) => {
            const progress = route.totalRequests > 0 ? (route.completedRequests / route.totalRequests) * 100 : 0;
            const isCompleted = route.status === 'completed';

            return (
              <Card
                key={route.id}
                sx={{
                  borderRadius: 0,
                  boxShadow: 'none',
                  backgroundColor: '#fff',
                  border: '1px solid #e0e0e0',
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, fontSize: 18, mb: 1, color: 'text.primary' }}>
                        Маршрут №{route.id}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                        <CalendarTodayIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                        <Typography variant="body2" sx={{ fontSize: 14, color: 'text.secondary' }}>
                          Дата {route.route_date}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 2 }}>
                        <Typography variant="body2" sx={{ fontSize: 14, color: 'text.secondary' }}>
                          Заявок: <span style={{ color: '#000' }}>{route.totalRequests}</span>
                        </Typography>
                        <Typography variant="body2" sx={{ fontSize: 14, color: 'text.secondary' }}>
                          Выполнено: <span style={{ color: '#000' }}>{route.completedRequests}</span>
                        </Typography>
                      </Box>
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{
                        fontSize: 14,
                        fontWeight: 500,
                        color: getStatusColor(route.status),
                      }}
                    >
                      {getStatusText(route.status)}
                    </Typography>
                  </Box>

                  {!isCompleted && route.totalRequests > 0 && (
                    <Box sx={{ mt: 2 }}>
                      <LinearProgress
                        variant="determinate"
                        value={progress}
                        sx={{
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: '#e0e0e0',
                          '& .MuiLinearProgress-bar': {
                            borderRadius: 4,
                            backgroundColor: '#2196f3',
                          },
                        }}
                      />
                      <Typography variant="body2" sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>
                        Прогресс: {route.completedRequests}/{route.totalRequests}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
