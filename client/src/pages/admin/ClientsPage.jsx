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

export default function ClientsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    contract_number: '',
    actual_address: '',
    tariff: '',
    status: 'active',
  });

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/clients', {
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

  const handleProcessRowUpdate = async (newRow) => {
    try {
      const payload = {
        name: newRow.name,
        contact_person: newRow.contact_person,
        phone: newRow.phone,
        email: newRow.email,
        legal_address: newRow.legal_address,
        actual_address: newRow.actual_address,
        contract_number: newRow.contract_number,
        tariff: newRow.tariff,
        status: newRow.status,
      };
      await axios.put(`http://localhost:4000/api/clients/${newRow.id}`, payload, { headers: authHeaders });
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

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить клиента?')) return;
    try {
      await axios.delete(`http://localhost:4000/api/clients/${id}`, { headers: authHeaders });
      fetchData();
    } catch (error) {
      console.error('Ошибка при удалении:', error);
      alert('Ошибка при удалении клиента. Попробуйте еще раз.');
    }
  };

  const handleOpenCreate = () => {
    setForm({
      name: '',
      phone: '',
      email: '',
      contract_number: '',
      actual_address: '',
      tariff: '',
      status: 'active',
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name,
        contact_person: '',
        phone: form.phone,
        email: form.email,
        legal_address: form.actual_address,
        actual_address: form.actual_address,
        contract_number: form.contract_number,
        contract_date: new Date().toISOString().split('T')[0],
        tariff: form.tariff === 'standard' ? 1500 : form.tariff === 'premium' ? 2200 : 1000,
        status: form.status,
      };
      await axios.post('http://localhost:4000/api/clients', payload, { headers: authHeaders });
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Ошибка при создании клиента:', error);
      alert('Ошибка при создании клиента. Попробуйте еще раз.');
    }
  };

  const getStatusLabel = (status) => {
    return status === 'active' ? 'Активен' : status === 'suspended' ? 'Приостановлен' : 'Завершен';
  };

  const getTariffLabel = (tariff) => {
    if (tariff >= 2000) return 'Премиум';
    if (tariff >= 1500) return 'Стандарт';
    return 'Базовый';
  };

  const columns = [
    {
      field: 'name',
      headerName: 'Наименование',
      flex: 1,
      minWidth: 180,
      maxWidth: 300,
      editable: true,
    },
    {
      field: 'phone',
      headerName: 'Телефон',
      flex: 0.9,
      minWidth: 140,
      maxWidth: 180,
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
      field: 'actual_address',
      headerName: 'Адрес',
      flex: 1.2,
      minWidth: 200,
      maxWidth: 350,
      editable: true,
    },
    {
      field: 'contract_number',
      headerName: 'Договор',
      flex: 0.8,
      minWidth: 120,
      maxWidth: 180,
      editable: true,
      renderCell: (params) => (params.value || '-'),
    },
    {
      field: 'tariff',
      headerName: 'Тариф',
      flex: 0.7,
      minWidth: 100,
      maxWidth: 140,
      editable: true,
      renderCell: (params) => getTariffLabel(params.value || 0),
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
        { value: 'suspended', label: 'Приостановлен' },
        { value: 'terminated', label: 'Завершен' },
      ],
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
          Клиенты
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
          Добавить клиента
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
              ? String(row.name || '').toLowerCase().includes(search.toLowerCase()) ||
                String(row.email || '').toLowerCase().includes(search.toLowerCase()) ||
                String(row.actual_address || '').toLowerCase().includes(search.toLowerCase())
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
              fontSize: { xs: 12, sm: 13 },
              padding: { xs: '8px 12px', sm: '12px 16px' },
              backgroundColor: 'transparent',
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
          Новый клиент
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
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            '&::-webkit-scrollbar': {
              display: 'none',
            },
          }}
        >
          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}
          >
            {/* Наименование клиента и Телефон */}
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5 }}>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Наименование клиента <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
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
            </Box>

            {/* Email и Номер договора */}
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5 }}>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Email
                </Typography>
                <TextField
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  fullWidth
                  size="medium"
                  placeholder=""
                  InputLabelProps={{ shrink: false }}
                />
              </Box>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Номер договора
                </Typography>
                <TextField
                  value={form.contract_number}
                  onChange={(e) => setForm((f) => ({ ...f, contract_number: e.target.value }))}
                  fullWidth
                  size="medium"
                  placeholder=""
                  InputLabelProps={{ shrink: false }}
                />
              </Box>
            </Box>

            {/* Фактический адрес на всю ширину */}
            <Box>
              <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                Фактический адрес <span style={{ color: 'red' }}>*</span>
              </Typography>
              <TextField
                value={form.actual_address}
                onChange={(e) => setForm((f) => ({ ...f, actual_address: e.target.value }))}
                required
                fullWidth
                size="medium"
                placeholder=""
                InputLabelProps={{ shrink: false }}
                multiline
                rows={2}
              />
            </Box>

            {/* Тариф и Статус */}
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5 }}>
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Тариф <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  select
                  value={form.tariff || ''}
                  onChange={(e) => setForm((f) => ({ ...f, tariff: e.target.value }))}
                  required
                  fullWidth
                  size="medium"
                  placeholder="Выберите тариф"
                  InputLabelProps={{ shrink: false }}
                  SelectProps={{
                    displayEmpty: true,
                    renderValue: (value) => {
                      if (!value) return <span style={{ color: '#999' }}>Выберите тариф</span>;
                      const tariffMap = {
                        standard: 'Стандарт',
                        premium: 'Премиум',
                        basic: 'Базовый',
                      };
                      return tariffMap[value] || value;
                    },
                  }}
                >
                  <MenuItem value="basic">Базовый</MenuItem>
                  <MenuItem value="standard">Стандарт</MenuItem>
                  <MenuItem value="premium">Премиум</MenuItem>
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
                  <MenuItem value="suspended">Приостановлен</MenuItem>
                  <MenuItem value="terminated">Завершен</MenuItem>
                </TextField>
              </Box>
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
            Создать
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
