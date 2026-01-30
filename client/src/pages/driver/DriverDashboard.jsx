import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Checkbox,
  FormControlLabel,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext.jsx';

// Форматирование имени водителя (сокращённый формат)
const formatDriverName = (fullName) => {
  if (!fullName) return '';
  const parts = fullName.split(' ');
  if (parts.length >= 3) {
    return `${parts[0]} ${parts[1].charAt(0)}.${parts[2].charAt(0)}.`;
  }
  return fullName;
};

export default function DriverDashboard() {
  const { token, user } = useAuth();
  const [route, setRoute] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [issueText, setIssueText] = useState('');
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [wasteRemoved, setWasteRemoved] = useState(true);
  const [documentsSigned, setDocumentsSigned] = useState(true);

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchRoute = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/driver/today-routes', {
        headers: authHeaders,
      });
      console.log('Today routes response:', res.data);
      if (res.data && res.data.length > 0) {
        setRoute(res.data[0]);
        fetchTasks(res.data[0].id);
      } else {
        setRoute(null);
        setTasks([]);
      }
    } catch (e) {
      console.error('Error fetching today routes:', e);
      console.error('Error response:', e.response?.data);
      setRoute(null);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async (routeId) => {
    if (!routeId) return;
    try {
      const res = await axios.get(`http://localhost:4000/api/driver/routes/${routeId}/requests`, {
        headers: authHeaders,
      });
      setTasks(res.data || []);
    } catch (e) {
      console.error(e);
      setTasks([]);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleOpenConfirmDialog = (task) => {
    setSelectedTask(task);
    setWasteRemoved(true);
    setDocumentsSigned(true);
    setConfirmDialogOpen(true);
  };

  const handleCloseConfirmDialog = () => {
    setConfirmDialogOpen(false);
    setSelectedTask(null);
    setWasteRemoved(true);
    setDocumentsSigned(true);
  };

  const handleConfirmComplete = async () => {
    if (!selectedTask) return;
    if (!wasteRemoved || !documentsSigned) {
      alert('Необходимо подтвердить все пункты');
      return;
    }
    try {
      await axios.post(
        `http://localhost:4000/api/driver/route-requests/${selectedTask.id}/complete`,
        {
          completed: true,
          issue_description: null,
        },
        { headers: authHeaders },
      );
      handleCloseConfirmDialog();
      if (route) {
        fetchTasks(route.id);
      }
    } catch (e) {
      console.error(e);
      alert('Ошибка при отметке задачи');
    }
  };

  const handleUncomplete = async (taskId) => {
    if (!window.confirm('Вы уверены, что хотите отменить выполнение этой задачи?')) {
      return;
    }
    try {
      await axios.post(
        `http://localhost:4000/api/driver/route-requests/${taskId}/complete`,
        {
          completed: false,
          issue_description: null,
        },
        { headers: authHeaders },
      );
      if (route) {
        fetchTasks(route.id);
      }
    } catch (e) {
      console.error(e);
      alert('Ошибка при отмене выполнения задачи');
    }
  };

  const handleOpenIssueDialog = (taskId) => {
    setSelectedTaskId(taskId);
    setIssueText('');
    setIssueDialogOpen(true);
  };

  const handleCloseIssueDialog = () => {
    setIssueDialogOpen(false);
    setSelectedTaskId(null);
    setIssueText('');
  };

  const handleSubmitIssue = async () => {
    if (!selectedTaskId) return;
    try {
      await axios.post(
        `http://localhost:4000/api/driver/route-requests/${selectedTaskId}/complete`,
        {
          completed: false,
          issue_description: issueText.trim() || null,
        },
        { headers: authHeaders },
      );
      handleCloseIssueDialog();
      if (route) {
        fetchTasks(route.id);
      }
    } catch (e) {
      console.error(e);
      alert('Ошибка при отправке проблемы');
    }
  };

  const completedCount = tasks.filter((t) => t.completed === 1).length;
  const totalCount = tasks.length;

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography>Загрузка...</Typography>
      </Box>
    );
  }

  if (!route) {
    return (
      <Box sx={{ px: 3, pt: 3 }}>
        <Typography variant="h5" sx={{ mb: 2, fontWeight: 600, fontSize: 24 }}>
          Маршрутный лист
        </Typography>
        <Typography sx={{ px: 3 }}>На сегодня маршрутов нет.</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', p: 0 }}>
      <Typography variant="h5" sx={{ fontWeight: 600, mb: 3, fontSize: 24, px: 3, pt: 3 }}>
        Маршрутный лист
      </Typography>

      {/* Карточка с информацией о маршруте */}
      <Box sx={{ px: 3, mb: 3 }}>
        <Card
          sx={{
            borderRadius: 0,
            boxShadow: 'none',
            backgroundColor: '#fff',
            border: '1px solid #e0e0e0',
          }}
        >
        <CardContent sx={{ p: 3 }}>
          {/* Дата и Машина в одной строке */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, position: 'relative' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CalendarTodayIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 14 }}>
                Дата
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500, fontSize: 14, color: 'text.primary' }}>
                {route.route_date}
              </Typography>
            </Box>
            <Box 
              sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1,
                position: 'absolute',
                left: '50%',
                transform: 'translateX(-50%)',
              }}
            >
              <LocalShippingIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 14 }}>
                Машина
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500, fontSize: 14, color: 'text.primary' }}>
                {route.vehicle_plate || '-'}
              </Typography>
            </Box>
            <Box sx={{ width: '1px' }} /> {/* Пустой элемент для баланса */}
          </Box>
          
          {/* Разделительная линия */}
          <Box sx={{ borderTop: '1px solid #e0e0e0', mb: 2 }} />
          
          {/* Номер маршрута и информация о заявках */}
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600, fontSize: 18, mb: 1, color: 'text.primary' }}>
              Маршрут №{route.id}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 14 }}>
              Заявок: {totalCount} | Выполнено: {completedCount}
            </Typography>
          </Box>
        </CardContent>
        </Card>
      </Box>

      {/* Список задач */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, px: 3, pb: 3 }}>
        {tasks.map((task, index) => (
          <Card
            key={task.id}
            sx={{
              borderRadius: 0,
              boxShadow: 'none',
              backgroundColor: '#fff',
              border: '1px solid #e0e0e0',
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                {/* Номер задачи */}
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    backgroundColor: '#f5f5f5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 600, fontSize: 18, color: 'text.primary' }}>
                    {task.execution_order || index + 1}
                  </Typography>
                </Box>

                {/* Информация о задаче */}
                <Box sx={{ flexGrow: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                    <Typography variant="h6" sx={{ fontWeight: 600, fontSize: 16 }}>
                      {task.client_name || 'Неизвестный клиент'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <LocationOnIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                    <Typography variant="body2" sx={{ fontSize: 14, color: 'text.secondary' }}>
                      {task.address || '-'}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2, position: 'relative' }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                      <Typography variant="body2" sx={{ fontSize: 14, color: '#757575', mb: 0.5 }}>
                        Тип отходов:
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: 14, color: '#000' }}>
                        {task.waste_type_name || '-'}
                      </Typography>
                    </Box>
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        position: 'absolute',
                        left: '50%',
                        transform: 'translateX(-50%)',
                      }}
                    >
                      <Typography variant="body2" sx={{ fontSize: 14, color: '#757575', mb: 0.5 }}>
                        Объём:
                      </Typography>
                      <Typography variant="body2" sx={{ fontSize: 14, color: '#000' }}>
                        {task.volume || 0} м³
                      </Typography>
                    </Box>
                    <Box sx={{ width: '1px' }} /> {/* Пустой элемент для баланса */}
                  </Box>

                  {/* Разделительная линия */}
                  {task.completed !== 1 && <Box sx={{ borderTop: '1px solid #e0e0e0', mb: 2, mt: 2 }} />}

                  {/* Кнопки действий */}
                  {task.completed !== 1 && (
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Button
                        variant="contained"
                        startIcon={<CheckCircleIcon />}
                        onClick={() => handleOpenConfirmDialog(task)}
                        sx={{
                          flex: 1,
                          bgcolor: '#000',
                          color: '#fff',
                          textTransform: 'none',
                          fontSize: 14,
                          fontWeight: 500,
                          py: 1.5,
                          '&:hover': {
                            bgcolor: '#222',
                          },
                        }}
                      >
                        Отметить
                      </Button>
                      <Button
                        variant="outlined"
                        startIcon={<WarningIcon />}
                        onClick={() => handleOpenIssueDialog(task.id)}
                        sx={{
                          flex: 1,
                          borderColor: '#e0e0e0',
                          color: 'text.primary',
                          textTransform: 'none',
                          fontSize: 14,
                          fontWeight: 500,
                          py: 1.5,
                          '&:hover': {
                            borderColor: '#bdbdbd',
                            backgroundColor: '#fafafa',
                          },
                        }}
                      >
                        Проблема
                      </Button>
                    </Box>
                  )}
                  {task.completed === 1 && (
                    <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Typography variant="body2" sx={{ color: 'success.main', fontSize: 14, fontWeight: 500 }}>
                        ✓ Выполнено
                      </Typography>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => handleUncomplete(task.id)}
                        sx={{
                          borderColor: '#e0e0e0',
                          color: 'text.primary',
                          textTransform: 'none',
                          fontSize: 12,
                          px: 1.5,
                          py: 0.5,
                          '&:hover': {
                            borderColor: '#bdbdbd',
                            backgroundColor: '#fafafa',
                          },
                        }}
                      >
                        Отменить
                      </Button>
                    </Box>
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      {/* Диалог для сообщения о проблеме */}
      <Dialog open={issueDialogOpen} onClose={handleCloseIssueDialog} maxWidth="sm" fullWidth>
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pb: 2,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Сообщить о проблеме
          </Typography>
          <IconButton
            onClick={handleCloseIssueDialog}
            size="small"
            sx={{
              color: 'text.secondary',
              '&:hover': {
                backgroundColor: '#f5f5f5',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1, color: 'text.primary' }}>
            Описание проблемы
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={6}
            value={issueText}
            onChange={(e) => setIssueText(e.target.value)}
            placeholder="Опишите возникшую проблему..."
            sx={{
              '& .MuiOutlinedInput-root': {
                '& fieldset': {
                  borderColor: '#e0e0e0',
                },
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={handleSubmitIssue}
            variant="contained"
            fullWidth
            sx={{
              bgcolor: '#000',
              color: '#fff',
              textTransform: 'none',
              py: 1.5,
              fontSize: 16,
              fontWeight: 500,
              '&:hover': {
                bgcolor: '#222',
              },
            }}
          >
            Отправить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Диалог подтверждения выполнения */}
      <Dialog open={confirmDialogOpen} onClose={handleCloseConfirmDialog} maxWidth="sm" fullWidth>
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pb: 2,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Подтверждение выполнения
          </Typography>
          <IconButton
            onClick={handleCloseConfirmDialog}
            size="small"
            sx={{
              color: 'text.secondary',
              '&:hover': {
                backgroundColor: '#f5f5f5',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 2, color: 'text.secondary' }}>
            Подтвердите выполнение заявки:
          </Typography>
          {selectedTask && (
            <Typography variant="body1" sx={{ mb: 3, fontWeight: 500 }}>
              {selectedTask.client_name || 'Неизвестный клиент'}
            </Typography>
          )}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={wasteRemoved}
                  onChange={(e) => setWasteRemoved(e.target.checked)}
                  sx={{
                    color: '#000',
                    '&.Mui-checked': {
                      color: '#000',
                    },
                  }}
                />
              }
              label="Отходы вывезены"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={documentsSigned}
                  onChange={(e) => setDocumentsSigned(e.target.checked)}
                  sx={{
                    color: '#000',
                    '&.Mui-checked': {
                      color: '#000',
                    },
                  }}
                />
              }
              label="Документы подписаны"
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={handleConfirmComplete}
            variant="contained"
            fullWidth
            sx={{
              bgcolor: '#000',
              color: '#fff',
              textTransform: 'none',
              py: 1.5,
              fontSize: 16,
              fontWeight: 500,
              '&:hover': {
                bgcolor: '#222',
              },
            }}
          >
            Подтвердить
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
