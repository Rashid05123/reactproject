import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
  FormGroup,
  TextField,
  Typography,
} from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ReportsPage() {
  const { token } = useAuth();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [reportParams, setReportParams] = useState({
    volume: true,
    revenue: true,
    vehicleLoad: true,
  });
  const [stats, setStats] = useState({
    volume: 0,
    revenue: 0,
    vehicleLoad: 0,
  });
  const [loading, setLoading] = useState(false);

  const authHeaders = { Authorization: `Bearer ${token}` };

  // Загружаем статистику при монтировании компонента
  useEffect(() => {
    if (!token) return;
    
    const fetchStats = async () => {
      try {
        const response = await axios.get('http://localhost:4000/api/reports/stats', {
          headers: authHeaders,
        });
        setStats(response.data);
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };
    fetchStats();
  }, [token]);

  const handleParamChange = (param) => {
    setReportParams((prev) => ({
      ...prev,
      [param]: !prev[param],
    }));
  };

  const handleGeneratePDF = async () => {
    if (!dateFrom || !dateTo) {
      alert('Пожалуйста, укажите период');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        'http://localhost:4000/api/reports/requests',
        {
          from: dateFrom,
          to: dateTo,
          includeVolume: reportParams.volume,
          includeRevenue: reportParams.revenue,
          includeVehicleLoad: reportParams.vehicleLoad,
        },
        {
          headers: authHeaders,
          responseType: 'blob',
        },
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `отчет_${dateFrom}_${dateTo}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      if (e.response?.data) {
        // Если ошибка в формате JSON
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const errorData = JSON.parse(reader.result);
            alert(errorData.message || 'Ошибка при генерации PDF');
          } catch {
            alert('Ошибка при генерации PDF');
          }
        };
        reader.readAsText(e.response.data);
      } else {
        alert('Ошибка при генерации PDF');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Конструктор отчётов */}
      <Card
        sx={{
          borderRadius: 2,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          backgroundColor: '#fff',
        }}
      >
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 3, fontSize: 18 }}>
            Конструктор отчётов
          </Typography>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ mb: 1.5, fontWeight: 500, fontSize: 14 }}>
              Период
            </Typography>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <TextField
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                placeholder="дд.мм.гггг"
                size="small"
                sx={{
                  flex: 1,
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: '#fafafa',
                    '& fieldset': {
                      borderColor: '#e0e0e0',
                    },
                  },
                }}
                InputLabelProps={{ shrink: false }}
              />
              <TextField
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                placeholder="дд.мм.гггг"
                size="small"
                sx={{
                  flex: 1,
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: '#fafafa',
                    '& fieldset': {
                      borderColor: '#e0e0e0',
                    },
                  },
                }}
                InputLabelProps={{ shrink: false }}
              />
            </Box>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="body2" sx={{ mb: 1.5, fontWeight: 500, fontSize: 14 }}>
              Параметры отчёта
            </Typography>
            <FormGroup>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={reportParams.volume}
                    onChange={() => handleParamChange('volume')}
                    sx={{
                      color: '#000',
                      '&.Mui-checked': {
                        color: '#000',
                      },
                    }}
                  />
                }
                label="Объём вывезенных отходов"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={reportParams.revenue}
                    onChange={() => handleParamChange('revenue')}
                    sx={{
                      color: '#000',
                      '&.Mui-checked': {
                        color: '#000',
                      },
                    }}
                  />
                }
                label="Доходы по клиентам"
              />
              <FormControlLabel
                control={
                  <Checkbox
                    checked={reportParams.vehicleLoad}
                    onChange={() => handleParamChange('vehicleLoad')}
                    sx={{
                      color: '#000',
                      '&.Mui-checked': {
                        color: '#000',
                      },
                    }}
                  />
                }
                label="Загрузка машин"
              />
            </FormGroup>
          </Box>

          <Button
            variant="contained"
            startIcon={<PictureAsPdfIcon />}
            onClick={handleGeneratePDF}
            disabled={!dateFrom || !dateTo || loading}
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
            Сформировать PDF
          </Button>
        </CardContent>
      </Card>

      {/* Сводная статистика */}
      <Box>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, fontSize: 18 }}>
          Сводная статистика
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
          <Card
            sx={{
              borderRadius: 2,
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              backgroundColor: '#fff',
            }}
          >
            <CardContent sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, fontSize: 28 }}>
                {stats.volume} м³
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 14 }}>
                Вывезено за месяц
              </Typography>
            </CardContent>
          </Card>

          <Card
            sx={{
              borderRadius: 2,
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              backgroundColor: '#fff',
            }}
          >
            <CardContent sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, fontSize: 28 }}>
                {new Intl.NumberFormat('ru-RU').format(stats.revenue)} ₽
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 14 }}>
                Доходы за месяц
              </Typography>
            </CardContent>
          </Card>

          <Card
            sx={{
              borderRadius: 2,
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              backgroundColor: '#fff',
            }}
          >
            <CardContent sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1, fontSize: 28 }}>
                {stats.vehicleLoad}%
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: 14 }}>
                Загрузка транспорта
              </Typography>
            </CardContent>
          </Card>
        </Box>
      </Box>
    </Box>
  );
}


