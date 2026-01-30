import { useEffect, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box,
  TextField,
  Typography,
  InputAdornment,
  Pagination,
  Card,
  CardContent,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext.jsx';

// Кастомный компонент пагинации
function CustomPagination({ page, count, onPageChange, total, pageSize }) {
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        width: '100%',
        gap: { xs: 2, sm: 0 },
      }}
    >
      <Typography
        variant="body2"
        sx={{ 
          fontSize: { xs: '12px', sm: '13px' }, 
          color: 'text.secondary', 
          whiteSpace: 'nowrap',
          paddingLeft: { xs: '12px', sm: '16px' },
          paddingTop: { xs: '8px', sm: '12px' },
          paddingBottom: { xs: '8px', sm: '12px' },
        }}
      >
        Показано {start}-{end} из {total} записей
      </Typography>
      <Pagination
        count={count}
        page={page}
        onChange={onPageChange}
        shape="rounded"
        showFirstButton={false}
        showLastButton={false}
        sx={{
          '& .MuiPagination-ul': {
            gap: '4px',
          },
          '& .MuiPaginationItem-root': {
            minWidth: { xs: '28px', sm: '32px' },
            height: { xs: '28px', sm: '32px' },
            fontSize: { xs: '12px', sm: '13px' },
            border: '1px solid #e0e0e0',
            borderRadius: '4px',
            '&.Mui-selected': {
              backgroundColor: '#000',
              color: '#fff',
              borderColor: '#000',
              '&:hover': {
                backgroundColor: '#000',
              },
            },
            '&:hover': {
              backgroundColor: '#f5f5f5',
            },
          },
        }}
      />
    </Box>
  );
}

const getStatusLabel = (status) => {
  const statusMap = {
    planned: 'Запланирован',
    in_progress: 'В работе',
    completed: 'Завершён',
  };
  return statusMap[status] || status;
};

// Форматирование имени водителя (сокращённый формат)
const formatDriverName = (fullName) => {
  if (!fullName) return '';
  const parts = fullName.split(' ');
  if (parts.length >= 3) {
    return `${parts[0]} ${parts[1].charAt(0)}.${parts[2].charAt(0)}.`;
  }
  return fullName;
};

export default function DispatcherPerformanceControlPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({
    activeRoutes: 0,
    completedRequests: 0,
    totalRequests: 0,
    vehiclesOnRoute: 0,
  });

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/routes/list', {
        params: { page: page + 1, pageSize },
        headers: authHeaders,
      });
      
      const routesData = res.data.data || [];
      
      // Подсчитываем статистику
      const activeRoutes = routesData.filter((r) => r.status === 'in_progress' || r.status === 'planned').length;
      const vehiclesOnRoute = new Set(
        routesData.filter((r) => r.status === 'in_progress' || r.status === 'planned').map((r) => r.vehicle_id)
      ).size;
      
      let completedRequests = 0;
      let totalRequests = 0;
      
      routesData.forEach((route) => {
        if (route.requests && Array.isArray(route.requests)) {
          totalRequests += route.requests.length;
          // Считаем выполненные заявки (проверяем поле completed)
          completedRequests += route.requests.filter((req) => req.completed === 1).length;
        }
      });

      setStats({
        activeRoutes,
        completedRequests,
        totalRequests,
        vehiclesOnRoute,
      });

      // Формируем строки для таблицы
      const tableRows = routesData.map((route) => {
        const requestsCount = route.requests && Array.isArray(route.requests) ? route.requests.length : 0;
        const completedCount = route.requests && Array.isArray(route.requests) 
          ? route.requests.filter((req) => req.completed === 1).length 
          : 0;
        
        return {
          id: route.id,
          route_number: `Маршрут №${route.id}`,
          driver_name: route.driver_name || '',
          vehicle_plate: route.vehicle_plate || '',
          total_requests: requestsCount,
          completed: completedCount,
          status: route.status || 'planned',
        };
      });

      setRows(tableRows);
      setTotal(res.data.total || 0);
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, token]);

  // Фильтрация по поисковому запросу
  const filteredRows = rows.filter((row) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      (row.route_number || '').toLowerCase().includes(searchLower) ||
      (row.driver_name || '').toLowerCase().includes(searchLower) ||
      (row.vehicle_plate || '').toLowerCase().includes(searchLower) ||
      (row.status || '').toLowerCase().includes(searchLower)
    );
  });

  const columns = [
    {
      field: 'route_number',
      headerName: 'Маршрут',
      flex: 1,
      minWidth: 150,
      maxWidth: 200,
      editable: false,
    },
    {
      field: 'driver_name',
      headerName: 'Водитель',
      flex: 1,
      minWidth: 150,
      maxWidth: 200,
      editable: false,
      renderCell: (params) => formatDriverName(params.value) || '-',
    },
    {
      field: 'vehicle_plate',
      headerName: 'Машина',
      flex: 0.8,
      minWidth: 120,
      maxWidth: 150,
      editable: false,
      renderCell: (params) => params.value || '-',
    },
    {
      field: 'total_requests',
      headerName: 'Заявок всего',
      flex: 0.8,
      minWidth: 100,
      maxWidth: 140,
      type: 'number',
      editable: false,
      renderCell: (params) => params.value || 0,
    },
    {
      field: 'completed',
      headerName: 'Выполнено',
      flex: 0.8,
      minWidth: 100,
      maxWidth: 140,
      type: 'number',
      editable: false,
      renderCell: (params) => params.value || 0,
    },
    {
      field: 'status',
      headerName: 'Статус',
      flex: 0.8,
      minWidth: 120,
      maxWidth: 150,
      editable: false,
      renderCell: (params) => getStatusLabel(params.value),
    },
  ];

  const pageCount = Math.ceil(total / pageSize);

  return (
    <Box sx={{ width: '100%', overflowX: 'auto' }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          mb: 3,
          gap: { xs: 2, sm: 0 },
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 500, fontSize: { xs: 18, sm: 20 } }}>
          Контроль выполнения
        </Typography>
      </Box>

      {/* Статистические карточки */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' },
          gap: 2,
          mb: 3,
        }}
      >
        <Card
          sx={{
            borderRadius: 1,
            border: '1px solid #e0e0e0',
            boxShadow: 'none',
          }}
        >
          <CardContent sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                fontSize: { xs: 24, sm: 28 },
                mb: 1,
                color: '#000',
                textAlign: 'center',
              }}
            >
              {stats.activeRoutes}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontSize: { xs: 13, sm: 14 },
                color: 'text.secondary',
                textAlign: 'center',
              }}
            >
              Активных маршрутов
            </Typography>
          </CardContent>
        </Card>

        <Card
          sx={{
            borderRadius: 1,
            border: '1px solid #e0e0e0',
            boxShadow: 'none',
          }}
        >
          <CardContent sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                fontSize: { xs: 24, sm: 28 },
                mb: 1,
                color: '#000',
                textAlign: 'center',
              }}
            >
              {stats.completedRequests}/{stats.totalRequests}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontSize: { xs: 13, sm: 14 },
                color: 'text.secondary',
                textAlign: 'center',
              }}
            >
              Выполнено заявок
            </Typography>
          </CardContent>
        </Card>

        <Card
          sx={{
            borderRadius: 1,
            border: '1px solid #e0e0e0',
            boxShadow: 'none',
          }}
        >
          <CardContent sx={{ p: 2.5, textAlign: 'center' }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                fontSize: { xs: 24, sm: 28 },
                mb: 1,
                color: '#000',
                textAlign: 'center',
              }}
            >
              {stats.vehiclesOnRoute}
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontSize: { xs: 13, sm: 14 },
                color: 'text.secondary',
                textAlign: 'center',
              }}
            >
              Машин на маршруте
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Box sx={{ mb: 2, width: '100%' }}>
        <TextField
          size="small"
          placeholder="Поиск..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: 'text.disabled' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            backgroundColor: '#fff !important',
            '& .MuiOutlinedInput-root': {
              borderRadius: 1,
              backgroundColor: '#fff !important',
              '& fieldset': {
                borderColor: '#e0e0e0',
              },
              '&:hover fieldset': {
                borderColor: '#bdbdbd',
              },
              '&.Mui-focused fieldset': {
                borderColor: '#bdbdbd',
              },
            },
          }}
        />
      </Box>
      <Box
        sx={{
          border: '1px solid #e0e0e0',
          borderRadius: 1,
          overflow: 'hidden',
          backgroundColor: '#fff',
          width: '100%',
          minWidth: { xs: '600px', sm: 'auto' },
        }}
      >
        <DataGrid
          rows={filteredRows}
          columns={columns}
          disableColumnMenu
          disableRowSelectionOnClick
          pagination
          paginationMode="server"
          rowCount={total}
          loading={loading}
          pageSizeOptions={[10, 20, 50]}
          paginationModel={{ page, pageSize }}
          onPaginationModelChange={(model) => {
            setPage(model.page);
            setPageSize(model.pageSize);
          }}
          slots={{
            pagination: CustomPagination,
          }}
          slotProps={{
            pagination: {
              page: page + 1,
              count: pageCount,
              onPageChange: (event, newPage) => {
                setPage(newPage - 1);
              },
              total,
              pageSize,
            },
          }}
          sx={{
            border: 'none',
            width: '100%',
            '& .MuiDataGrid-columnHeaders': {
              backgroundColor: '#fafafa !important',
              borderBottom: '1px solid #e0e0e0',
              fontSize: { xs: 12, sm: 13 },
              fontWeight: 500,
            },
            '& .MuiDataGrid-columnHeader': {
              backgroundColor: '#fafafa !important',
              '&:focus': {
                backgroundColor: '#fafafa !important',
              },
              '&:focus-within': {
                backgroundColor: '#fafafa !important',
              },
            },
            '& .MuiDataGrid-cell': {
              borderBottom: '1px solid #f0f0f0',
              fontSize: { xs: 12, sm: 13 },
              padding: { xs: '8px 12px', sm: '12px 16px' },
              backgroundColor: 'transparent',
            },
            '& .MuiDataGrid-row:hover': {
              backgroundColor: '#fafafa',
            },
          }}
        />
      </Box>
    </Box>
  );
}

