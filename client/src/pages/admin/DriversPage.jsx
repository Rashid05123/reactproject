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
  MenuItem,
  TextField,
  Typography,
  InputAdornment,
  Pagination,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext.jsx';

const statusOptions = [
  { value: 'available', label: 'Доступен' },
  { value: 'on_route', label: 'На маршруте' },
  { value: 'vacation', label: 'Отпуск' },
];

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
        sx={{ fontSize: { xs: '12px', sm: '13px' }, color: 'text.secondary', whiteSpace: 'nowrap' }}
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

export default function DriversPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    status: 'available',
  });

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/drivers', {
        params: { page: page + 1, pageSize },
        headers: authHeaders,
      });
      setRows(res.data.data);
      setTotal(res.data.total);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, token]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({
      full_name: '',
      phone: '',
      status: 'available',
    });
    setDialogOpen(true);
  };

  const handleEdit = (row) => {
    setEditingId(row.id);
    setForm({
      full_name: row.full_name || '',
      phone: row.phone || '',
      status: row.status || 'available',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        await axios.put(`http://localhost:4000/api/drivers/${editingId}`, form, { headers: authHeaders });
      } else {
        await axios.post('http://localhost:4000/api/drivers', form, { headers: authHeaders });
      }
      setDialogOpen(false);
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Ошибка при сохранении');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Вы уверены, что хотите удалить этого водителя?')) return;
    try {
      await axios.delete(`http://localhost:4000/api/drivers/${id}`, { headers: authHeaders });
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Ошибка при удалении');
    }
  };

  const handleProcessRowUpdate = async (newRow, oldRow) => {
    try {
      const rowId = oldRow?.id || newRow?.id;
      if (!rowId) {
        throw new Error('Неверные данные строки: отсутствует ID');
      }

      const payload = {
        full_name: newRow.hasOwnProperty('full_name') ? String(newRow.full_name) : oldRow.full_name,
        phone: newRow.hasOwnProperty('phone') ? String(newRow.phone || '') : oldRow.phone,
        status: newRow.hasOwnProperty('status') ? String(newRow.status) : oldRow.status,
      };

      await axios.put(`http://localhost:4000/api/drivers/${rowId}`, payload, { headers: authHeaders });
      fetchData();
      return { ...oldRow, ...newRow, id: rowId };
    } catch (error) {
      console.error('Ошибка при сохранении:', error.response?.data || error.message, error);
      throw error;
    }
  };

  const handleProcessRowUpdateError = (error) => {
    console.error('Ошибка при обновлении строки:', error);
    alert('Ошибка при сохранении изменений. Попробуйте еще раз.');
  };

  const getStatusLabel = (status) => {
    const option = statusOptions.find((opt) => opt.value === status);
    return option ? option.label : status;
  };


  const columns = [
    {
      field: 'full_name',
      headerName: 'ФИО',
      flex: 1.5,
      minWidth: 200,
      maxWidth: 400,
      editable: true,
    },
    {
      field: 'phone',
      headerName: 'Телефон',
      flex: 1,
      minWidth: 150,
      maxWidth: 250,
      editable: true,
      renderCell: (params) => params.value || '-',
    },
    {
      field: 'status',
      headerName: 'Статус',
      flex: 0.8,
      minWidth: 120,
      maxWidth: 180,
      type: 'singleSelect',
      editable: true,
      valueOptions: statusOptions.map((opt) => opt.value),
      renderCell: (params) => getStatusLabel(params.value),
    },
    {
      field: 'actions',
      headerName: 'Действия',
      flex: 0.5,
      minWidth: 100,
      maxWidth: 150,
      sortable: false,
      editable: false,
      renderCell: (params) => (
        <IconButton
          size="small"
          onClick={() => handleDelete(params.row.id)}
          sx={{
            color: 'error.main',
            '&:hover': {
              backgroundColor: 'error.light',
              color: 'error.dark',
            },
          }}
        >
          <DeleteIcon fontSize="small" />
        </IconButton>
      ),
    },
  ];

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
          Водители
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleOpenCreate}
          sx={{
            textTransform: 'none',
            bgcolor: '#000',
            '&:hover': { bgcolor: '#222' },
            fontSize: { xs: 12, sm: 14 },
            px: { xs: 1.5, sm: 2 },
          }}
        >
          Добавить водителя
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
            '& .MuiOutlinedInput-input': {
              fontSize: { xs: 12, sm: 13 },
              backgroundColor: '#fff !important',
            },
            '& .MuiInputBase-root': {
              backgroundColor: '#fff !important',
            },
            '& .MuiInputBase-input': {
              backgroundColor: '#fff !important',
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
          rows={rows.filter((row) =>
            search
              ? String(row.full_name || '')
                  .toLowerCase()
                  .includes(search.toLowerCase()) ||
                String(row.phone || '')
                  .toLowerCase()
                  .includes(search.toLowerCase())
              : true,
          )}
          columns={columns}
          disableColumnMenu
          disableRowSelectionOnClick
          pagination
          paginationMode="server"
          rowCount={total}
          loading={loading}
          pageSizeOptions={[10]}
          pageSize={10}
          page={page}
          onPaginationModelChange={(model) => {
            setPage(model.page);
            setPageSize(model.pageSize);
          }}
          processRowUpdate={handleProcessRowUpdate}
          onProcessRowUpdateError={handleProcessRowUpdateError}
          editMode="cell"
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
              '&:hover': {
                backgroundColor: '#fafafa !important',
              },
            },
            '& .MuiDataGrid-row': {
              backgroundColor: '#fff',
              borderBottom: '1px solid #e0e0e0',
              '&:hover': {
                backgroundColor: '#f5f5f5',
              },
            },
            '& .MuiDataGrid-cell': {
              backgroundColor: 'transparent',
            },
            '& .MuiDataGrid-cell': {
              fontSize: { xs: 12, sm: 13 },
              padding: { xs: '8px 12px', sm: '12px 16px' },
            },
            '& .MuiDataGrid-columnHeader': {
              padding: { xs: '8px 12px', sm: '12px 16px' },
              fontSize: { xs: 12, sm: 13 },
            },
            '& .MuiDataGrid-footerContainer': {
              borderTop: '1px solid #e0e0e0',
              justifyContent: 'space-between',
              padding: { xs: '8px 12px', sm: '12px 16px' },
              flexWrap: 'wrap',
            },
            '& .MuiDataGrid-paginationInfo': {
              display: 'none',
            },
          }}
          slots={{
            pagination: CustomPagination,
          }}
          slotProps={{
            pagination: {
              page: page + 1,
              count: Math.ceil(total / pageSize),
              total: total,
              pageSize: pageSize,
              onPageChange: (e, newPage) => {
                setPage(newPage - 1);
              },
            },
          }}
        />
      </Box>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {editingId ? 'Редактирование водителя' : 'Новый водитель'}
          <IconButton onClick={() => setDialogOpen(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 1 }}>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                ФИО
              </Typography>
              <TextField
                fullWidth
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                size="medium"
                InputLabelProps={{ shrink: false }}
              />
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                Телефон
              </Typography>
              <TextField
                fullWidth
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+7 (__) ___-__-__"
                size="medium"
                InputLabelProps={{ shrink: false }}
              />
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                Статус
              </Typography>
              <TextField
                fullWidth
                select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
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
        </DialogContent>
        <DialogActions sx={{ p: 2.5, pt: 1 }}>
          <Button
            onClick={handleSave}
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
            {editingId ? 'Сохранить' : 'Создать'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

