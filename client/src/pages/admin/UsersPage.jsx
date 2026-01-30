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

const roleOptions = [
  { value: 'admin', label: 'Администратор' },
  { value: 'dispatcher', label: 'Диспетчер' },
  { value: 'driver', label: 'Водитель' },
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

export default function UsersPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'dispatcher',
    status: 'active',
    password: '',
  });

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/users', {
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
    setEditing(null);
    setForm({
      full_name: '',
      email: '',
      phone: '',
      role: 'dispatcher',
      status: 'active',
      password: '',
    });
    setDialogOpen(true);
  };

  const handleEdit = (row) => {
    setEditing(row);
    setForm({
      full_name: row.full_name || '',
      email: row.email,
      phone: row.phone || '',
      role: row.role,
      status: row.status || 'active',
      password: '',
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить пользователя?')) return;
    await axios.delete(`http://localhost:4000/api/users/${id}`, { headers: authHeaders });
    fetchData();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      full_name: form.full_name,
      email: form.email,
      phone: form.phone,
      role: form.role,
      status: form.status,
    };
    if (form.password) {
      payload.password_hash = form.password; // на бэке пока нет спец-логики смены пароля, оставляем как есть
    }

    if (editing) {
      await axios.put(`http://localhost:4000/api/users/${editing.id}`, payload, { headers: authHeaders });
    } else {
      // Для создания пользователя нужен хеш пароля - в реальном проекте лучше отдельный эндпоинт.
      await axios.post('http://localhost:4000/api/users', payload, { headers: authHeaders });
    }

    setDialogOpen(false);
    fetchData();
  };

  const getRoleLabel = (role) => {
    const roleMap = {
      admin: 'Администратор',
      dispatcher: 'Диспетчер',
      driver: 'Водитель',
    };
    return roleMap[role] || role;
  };

  const handleProcessRowUpdate = async (newRow) => {
    try {
      const payload = {
        full_name: newRow.full_name,
        email: newRow.email,
        phone: newRow.phone,
        role: newRow.role,
        status: newRow.status,
      };
      await axios.put(`http://localhost:4000/api/users/${newRow.id}`, payload, { headers: authHeaders });
      fetchData();
      return newRow;
    } catch (error) {
      console.error('Ошибка при сохранении:', error);
      throw error;
    }
  };

  const handleProcessRowUpdateError = (error) => {
    console.error('Ошибка при обновлении строки:', error);
    alert('Ошибка при сохранении изменений. Попробуйте еще раз.');
  };

  const columns = [
    {
      field: 'full_name',
      headerName: 'ФИО',
      flex: 1,
      minWidth: 150,
      maxWidth: 300,
      editable: true,
    },
    {
      field: 'email',
      headerName: 'Email',
      flex: 1,
      minWidth: 150,
      maxWidth: 250,
      editable: true,
    },
    {
      field: 'phone',
      headerName: 'Телефон',
      flex: 0.8,
      minWidth: 140,
      maxWidth: 180,
      editable: true,
    },
    {
      field: 'role',
      headerName: 'Роль',
      flex: 0.7,
      minWidth: 120,
      maxWidth: 160,
      type: 'singleSelect',
      editable: true,
      valueOptions: roleOptions.map((r) => ({ value: r.value, label: r.label })),
      renderCell: (params) => getRoleLabel(params.value),
    },
    {
      field: 'status',
      headerName: 'Статус',
      flex: 0.6,
      minWidth: 100,
      maxWidth: 120,
      type: 'singleSelect',
      editable: true,
      valueOptions: [
        { value: 'active', label: 'Активен' },
        { value: 'inactive', label: 'Неактивен' },
      ],
      renderCell: (params) => (params.value === 'active' ? 'Активен' : 'Неактивен'),
    },
    {
      field: 'actions',
      headerName: 'Действия',
      flex: 0.5,
      minWidth: 100,
      maxWidth: 150,
      sortable: false,
      editable: false,
      renderCell: (params) => {
        if (!params.row || !params.row.id) return null;
        return (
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
        );
      },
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
          Пользователи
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
          Зарегистрировать пользователя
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
                String(row.email || '')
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

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          sx: {
            borderRadius: 2,
          },
        }}
      >
        <DialogTitle
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            pb: 2,
            fontWeight: 600,
            fontSize: 18,
          }}
        >
          {editing ? 'Редактирование пользователя' : 'Регистрация пользователя'}
          <IconButton
            onClick={() => setDialogOpen(false)}
            size="small"
            sx={{
              color: 'text.secondary',
              '&:hover': {
                backgroundColor: '#f5f5f5',
              },
            }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent
          sx={{
            pt: 0,
            maxHeight: '70vh',
            overflowY: 'auto',
            // Скрываем scrollbar полностью, но оставляем прокрутку
            scrollbarWidth: 'none', // Firefox
            msOverflowStyle: 'none', // IE и Edge
            '&::-webkit-scrollbar': {
              display: 'none', // Chrome, Safari, Opera
            },
          }}
        >
          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}
          >
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                ФИО <span style={{ color: 'red' }}>*</span>
              </Typography>
              <TextField
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                required
                fullWidth
                size="medium"
                placeholder=""
                InputLabelProps={{ shrink: false }}
              />
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                Email <span style={{ color: 'red' }}>*</span>
              </Typography>
              <TextField
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
                fullWidth
                size="medium"
                placeholder=""
                InputLabelProps={{ shrink: false }}
              />
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                Телефон
              </Typography>
              <TextField
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                fullWidth
                size="medium"
                placeholder="+7 (___) ___-__-__"
                InputLabelProps={{ shrink: false }}
              />
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                Роль <span style={{ color: 'red' }}>*</span>
              </Typography>
              <TextField
                select
                value={form.role || ''}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                required
                fullWidth
                size="medium"
                placeholder="Выберите роль"
                InputLabelProps={{ shrink: false }}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (value) => {
                    if (!value) return <span style={{ color: '#999' }}>Выберите роль</span>;
                    return roleOptions.find((r) => r.value === value)?.label || value;
                  },
                }}
              >
                {roleOptions.map((r) => (
                  <MenuItem key={r.value} value={r.value}>
                    {r.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                Статус <span style={{ color: 'red' }}>*</span>
              </Typography>
              <TextField
                select
                value={form.status || 'active'}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                required
                fullWidth
                size="medium"
                InputLabelProps={{ shrink: false }}
              >
                <MenuItem value="active">Активен</MenuItem>
                <MenuItem value="inactive">Неактивен</MenuItem>
              </TextField>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, pt: 2 }}>
          <Button
            onClick={handleSubmit}
            variant="contained"
            fullWidth
            sx={{
              bgcolor: '#000',
              color: '#fff',
              textTransform: 'none',
              py: 1.5,
              fontSize: 14,
              fontWeight: 500,
              '&:hover': {
                bgcolor: '#222',
              },
            }}
          >
            {editing ? 'Сохранить' : 'Создать'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}


