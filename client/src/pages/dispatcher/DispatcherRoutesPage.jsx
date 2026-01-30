import { useEffect, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
  InputAdornment,
  Pagination,
  MenuItem,
  Checkbox,
  FormControlLabel,
  FormGroup,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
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

const statusOptions = [
  { value: 'planned', label: 'Запланирован' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'completed', label: 'Завершён' },
];

const getStatusLabel = (status) => {
  const option = statusOptions.find((opt) => opt.value === status);
  return option ? option.label : status;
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

export default function DispatcherRoutesPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [form, setForm] = useState({
    route_date: '',
    vehicle_id: '',
    driver_id: '',
    status: 'planned',
    selectedRequests: [],
  });
  const [error, setError] = useState('');

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/routes/list', {
        params: { page: page + 1, pageSize },
        headers: authHeaders,
      });
      setRows(res.data.data || []);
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

  const loadRefs = async () => {
    const [vRes, dRes, rRes] = await Promise.all([
      axios.get('http://localhost:4000/api/vehicles', { headers: authHeaders }),
      axios.get('http://localhost:4000/api/drivers', { headers: authHeaders }),
      axios.get('http://localhost:4000/api/requests/list', { headers: authHeaders }),
    ]);
    setVehicles(vRes.data.data);
    setDrivers(dRes.data.data);
    setRequests(rRes.data.data);
  };

  const handleOpenCreate = async () => {
    setError('');
    await loadRefs();
    setForm({
      route_date: '',
      vehicle_id: '',
      driver_id: '',
      status: 'planned',
      selectedRequests: [],
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (form.selectedRequests.length === 0) {
        setError('Выберите хотя бы одну заявку');
        return;
      }

      const ids = form.selectedRequests.map((id, index) => ({
        request_id: Number(id),
        execution_order: index + 1,
      }));

      const payload = {
        route_date: form.route_date,
        vehicle_id: Number(form.vehicle_id),
        driver_id: Number(form.driver_id),
        requests: ids,
      };

      await axios.post('http://localhost:4000/api/routes/create-with-requests', payload, {
        headers: authHeaders,
      });
      setDialogOpen(false);
      fetchData();
    } catch (e) {
      setError(e.response?.data?.message || 'Ошибка создания маршрута');
    }
  };

  const handleRequestToggle = (requestId) => {
    setForm((prev) => {
      const isSelected = prev.selectedRequests.includes(requestId);
      if (isSelected) {
        return {
          ...prev,
          selectedRequests: prev.selectedRequests.filter((id) => id !== requestId),
        };
      } else {
        return {
          ...prev,
          selectedRequests: [...prev.selectedRequests, requestId],
        };
      }
    });
  };

  // Фильтрация по поисковому запросу
  const filteredRows = rows.filter((row) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      (row.vehicle_plate || '').toLowerCase().includes(searchLower) ||
      (row.driver_name || '').toLowerCase().includes(searchLower) ||
      (row.status || '').toLowerCase().includes(searchLower) ||
      (row.route_date || '').toLowerCase().includes(searchLower)
    );
  });

  const columns = [
    {
      field: 'route_date',
      headerName: 'Дата',
      flex: 0.8,
      minWidth: 120,
      maxWidth: 150,
      editable: false,
      renderCell: (params) => params.value || '-',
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
      field: 'driver_name',
      headerName: 'Водитель',
      flex: 1,
      minWidth: 150,
      maxWidth: 200,
      editable: false,
      renderCell: (params) => formatDriverName(params.value) || '-',
    },
    {
      field: 'requests',
      headerName: 'Заявки',
      flex: 1.2,
      minWidth: 200,
      maxWidth: 300,
      editable: false,
      renderCell: (params) => {
        if (!params.row.requests || !Array.isArray(params.row.requests) || params.row.requests.length === 0) {
          return '-';
        }
        const requestNumbers = params.row.requests
          .map((req) => `Заявка №${req.request_id}`)
          .join(', ');
        return requestNumbers;
      },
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
          mb: 2,
          gap: { xs: 2, sm: 0 },
        }}
      >
        <Typography variant="h6" sx={{ fontWeight: 500, fontSize: { xs: 18, sm: 20 } }}>
          Маршруты
        </Typography>
        <Button
          variant="contained"
          onClick={handleOpenCreate}
          startIcon={<AddIcon />}
          sx={{
            textTransform: 'none',
            bgcolor: '#000',
            '&:hover': { bgcolor: '#222' },
            fontSize: { xs: 12, sm: 14 },
            px: { xs: 1.5, sm: 2 },
          }}
        >
          Создать маршрут
        </Button>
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

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Новый маршрут
          <IconButton onClick={() => setDialogOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 1 }}
          >
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5 }}>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Дата маршрута <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  type="date"
                  value={form.route_date}
                  onChange={(e) => setForm((f) => ({ ...f, route_date: e.target.value }))}
                  fullWidth
                  size="medium"
                  placeholder="дд.мм.гггг"
                  InputLabelProps={{ shrink: false }}
                  required
                />
              </Box>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Машина <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  select
                  value={form.vehicle_id}
                  onChange={(e) => setForm((f) => ({ ...f, vehicle_id: e.target.value }))}
                  fullWidth
                  size="medium"
                  placeholder="Выберите машину"
                  InputLabelProps={{ shrink: false }}
                  required
                >
                  {vehicles.map((v) => (
                    <MenuItem key={v.id} value={v.id}>
                      {v.plate_number}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Водитель <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  select
                  value={form.driver_id}
                  onChange={(e) => setForm((f) => ({ ...f, driver_id: e.target.value }))}
                  fullWidth
                  size="medium"
                  placeholder="Выберите водителя"
                  InputLabelProps={{ shrink: false }}
                  required
                >
                  {drivers.map((d) => (
                    <MenuItem key={d.id} value={d.id}>
                      {d.full_name}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Статус
                </Typography>
                <TextField
                  select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  fullWidth
                  size="medium"
                  InputLabelProps={{ shrink: false }}
                >
                  {statusOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1.5, fontWeight: 500, fontSize: 14 }}>
                Связанные заявки
              </Typography>
              <Box
                sx={{
                  border: '1px solid #e0e0e0',
                  borderRadius: 1,
                  p: 2,
                  backgroundColor: '#fff',
                  maxHeight: 200,
                  overflowY: 'auto',
                }}
              >
                <FormGroup>
                  {requests.map((request) => {
                    const clientName = request.client_name || 'Неизвестный клиент';
                    return (
                      <FormControlLabel
                        key={request.id}
                        control={
                          <Checkbox
                            checked={form.selectedRequests.includes(request.id)}
                            onChange={() => handleRequestToggle(request.id)}
                          />
                        }
                        label={`Заявка №${request.id} - ${clientName}`}
                      />
                    );
                  })}
                </FormGroup>
              </Box>
            </Box>
            {error && (
              <Typography color="error" variant="body2">
                {error}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={handleSubmit}
            variant="contained"
            fullWidth
            sx={{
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
            Создать
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

