import { useEffect, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box,
  Button,
  TextField,
  Typography,
  InputAdornment,
  Pagination,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  MenuItem,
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

const getStatusLabel = (status) => {
  const statusMap = {
    new: 'Новая',
    planned: 'Запланирована',
    in_progress: 'В обработке',
    completed: 'Завершена',
    cancelled: 'Отменена',
  };
  return statusMap[status] || status;
};

export default function RequestsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [clients, setClients] = useState([]);
  const [wasteTypes, setWasteTypes] = useState([]);
  const [form, setForm] = useState({
    client_id: '',
    waste_type_id: '',
    address: '',
    volume: '',
    planned_date: '',
    status: 'new',
  });

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/requests/list', {
        params: { page: page + 1, pageSize },
        headers: authHeaders,
      });
      console.log('Requests API response:', res.data);
      if (res.data && Array.isArray(res.data.data)) {
        setRows(res.data.data);
        setTotal(res.data.total || 0);
        console.log('Loaded rows:', res.data.data.length, 'Total:', res.data.total);
      } else {
        console.error('Unexpected response format:', res.data);
        setRows([]);
        setTotal(0);
      }
    } catch (e) {
      console.error('Error fetching requests:', e.response?.data || e.message, e);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, token]);

  // Загружаем клиентов и типы отходов для выпадающих списков
  useEffect(() => {
    if (!token) return;
    const fetchClients = async () => {
      try {
        const res = await axios.get('http://localhost:4000/api/clients', {
          params: { page: 1, pageSize: 1000 },
          headers: authHeaders,
        });
        setClients(res.data.data || []);
      } catch (e) {
        console.error('Error fetching clients:', e);
      }
    };
    const fetchWasteTypes = async () => {
      try {
        const res = await axios.get('http://localhost:4000/api/waste-types', {
          params: { page: 1, pageSize: 1000 },
          headers: authHeaders,
        });
        setWasteTypes(res.data.data || []);
      } catch (e) {
        console.error('Error fetching waste types:', e);
      }
    };
    fetchClients();
    fetchWasteTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleOpenCreate = () => {
    setForm({
      client_id: '',
      waste_type_id: '',
      address: '',
      volume: '',
      planned_date: '',
      status: 'new',
    });
    setDialogOpen(true);
  };

  const handleClose = () => {
    setDialogOpen(false);
  };

  const handleProcessRowUpdate = async (newRow, oldRow) => {
    try {
      // MUI DataGrid передает только измененные поля в newRow, поэтому используем oldRow для получения id
      const rowId = oldRow?.id || newRow?.id;
      
      if (!rowId) {
        console.error('Row ID is missing. newRow:', newRow, 'oldRow:', oldRow);
        throw new Error('Неверные данные строки: отсутствует ID');
      }
      
      // Получаем полные данные заявки с сервера, чтобы получить client_id и waste_type_id
      const fullRequest = await axios.get(`http://localhost:4000/api/requests/${rowId}`, { headers: authHeaders });
      const requestData = fullRequest.data;
      
      if (!requestData) {
        throw new Error('Данные заявки не найдены');
      }
      
      // Объединяем старые данные с новыми изменениями
      const mergedRow = { ...oldRow, ...newRow, id: rowId };
      
      // planned_date не редактируется, всегда используем значение из requestData
      const payload = {
        client_id: requestData.client_id,
        waste_type_id: requestData.waste_type_id,
        address: newRow.hasOwnProperty('address') ? String(newRow.address) : requestData.address,
        volume: newRow.hasOwnProperty('volume') ? Number(newRow.volume) : Number(requestData.volume),
        requested_date: requestData.requested_date,
        planned_date: requestData.planned_date || null,
        status: newRow.hasOwnProperty('status') ? String(newRow.status) : requestData.status,
      };
      
      await axios.put(`http://localhost:4000/api/requests/${rowId}`, payload, { headers: authHeaders });
      fetchData();
      return mergedRow;
    } catch (error) {
      console.error('Ошибка при сохранении:', error.response?.data || error.message);
      throw error;
    }
  };

  const handleProcessRowUpdateError = (error) => {
    console.error('Ошибка при обновлении строки:', error);
    alert('Ошибка при сохранении изменений. Попробуйте еще раз.');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить заявку?')) return;
    try {
      await axios.delete(`http://localhost:4000/api/requests/${id}`, { headers: authHeaders });
      fetchData();
    } catch (error) {
      console.error('Ошибка при удалении:', error);
      alert('Ошибка при удалении заявки. Попробуйте еще раз.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        client_id: Number(form.client_id),
        waste_type_id: Number(form.waste_type_id),
        address: form.address,
        volume: Number(form.volume),
        requested_date: new Date().toISOString().split('T')[0],
        planned_date: form.planned_date || null,
        status: form.status,
      };
      await axios.post('http://localhost:4000/api/requests', payload, { headers: authHeaders });
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error('Ошибка при создании заявки:', error);
      alert('Ошибка при создании заявки. Попробуйте еще раз.');
    }
  };

  const columns = [
    {
      field: 'client_name',
      headerName: 'Клиент',
      flex: 1,
      minWidth: 180,
      maxWidth: 300,
      editable: false,
    },
    {
      field: 'waste_type_name',
      headerName: 'Тип отходов',
      flex: 1,
      minWidth: 150,
      maxWidth: 250,
      editable: false,
      renderCell: (params) => {
        const name = params.value || '';
        // Если название содержит "ТБО", показываем просто "ТБО"
        if (name.includes('ТБО')) {
          return 'ТБО';
        }
        return name;
      },
    },
    {
      field: 'address',
      headerName: 'Адрес',
      flex: 1.2,
      minWidth: 200,
      maxWidth: 350,
      editable: true,
    },
    {
      field: 'volume',
      headerName: 'Объём (м³)',
      flex: 0.7,
      minWidth: 100,
      maxWidth: 140,
      type: 'number',
      editable: true,
      renderCell: (params) => params.value || 0,
    },
    {
      field: 'planned_date',
      headerName: 'Плановая дата',
      flex: 0.8,
      minWidth: 120,
      maxWidth: 180,
      editable: false,
      renderCell: (params) => (params.value || '-'),
    },
    {
      field: 'status',
      headerName: 'Статус',
      flex: 0.7,
      minWidth: 100,
      maxWidth: 140,
      type: 'singleSelect',
      editable: true,
      valueOptions: ['new', 'planned', 'in_progress', 'completed', 'cancelled'],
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
          Заявки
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
          Создать заявку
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
          rows={rows || []}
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
          processRowUpdate={(newRow, oldRow) => handleProcessRowUpdate(newRow, oldRow)}
          onProcessRowUpdateError={handleProcessRowUpdateError}
          editMode="cell"
          getRowId={(row) => row?.id || Math.random()}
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
        onClose={handleClose}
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
          Новая заявка
          <IconButton
            onClick={handleClose}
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
        <form onSubmit={handleSubmit}>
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
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              {/* Клиент и Тип отходов - в две колонки */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5 }}>
                <Box>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                    Клиент <span style={{ color: 'red' }}>*</span>
                  </Typography>
                  <TextField
                    select
                    value={form.client_id}
                    onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                    fullWidth
                    required
                    size="medium"
                    placeholder="Выберите клиента"
                    InputLabelProps={{ shrink: false }}
                    SelectProps={{
                      displayEmpty: true,
                    }}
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
                      Выберите клиента
                    </MenuItem>
                    {clients.map((client) => (
                      <MenuItem key={client.id} value={client.id}>
                        {client.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                    Тип отходов <span style={{ color: 'red' }}>*</span>
                  </Typography>
                  <TextField
                    select
                    value={form.waste_type_id}
                    onChange={(e) => setForm({ ...form, waste_type_id: e.target.value })}
                    fullWidth
                    required
                    size="medium"
                    placeholder="Выберите тип"
                    InputLabelProps={{ shrink: false }}
                    SelectProps={{
                      displayEmpty: true,
                    }}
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
                      Выберите тип
                    </MenuItem>
                    {wasteTypes.map((wt) => (
                      <MenuItem key={wt.id} value={wt.id}>
                        {wt.name.includes('ТБО') ? 'ТБО' : wt.name}
                      </MenuItem>
                    ))}
                  </TextField>
                </Box>
              </Box>

              {/* Адрес - на всю ширину */}
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Адрес <span style={{ color: 'red' }}>*</span>
                </Typography>
                <TextField
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  fullWidth
                  required
                  size="medium"
                  placeholder=""
                  InputLabelProps={{ shrink: false }}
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

              {/* Объём и Плановая дата - в две колонки */}
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2.5 }}>
                <Box>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                    Объём (м³) <span style={{ color: 'red' }}>*</span>
                  </Typography>
                  <TextField
                    type="number"
                    value={form.volume}
                    onChange={(e) => setForm({ ...form, volume: e.target.value })}
                    fullWidth
                    required
                    size="medium"
                    placeholder=""
                    inputProps={{ min: 0, step: 0.1 }}
                    InputLabelProps={{ shrink: false }}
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
                <Box>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                    Плановая дата
                  </Typography>
                  <TextField
                    type="date"
                    value={form.planned_date}
                    onChange={(e) => setForm({ ...form, planned_date: e.target.value })}
                    fullWidth
                    size="medium"
                    placeholder="ДД.ММ.ГГГГ"
                    InputLabelProps={{ shrink: false }}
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
              </Box>

              {/* Статус - на всю ширину */}
              <Box>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 500, fontSize: 14 }}>
                  Статус
                </Typography>
                <TextField
                  select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  fullWidth
                  size="medium"
                  InputLabelProps={{ shrink: false }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      backgroundColor: '#fafafa',
                      '& fieldset': {
                        borderColor: '#e0e0e0',
                      },
                    },
                  }}
                >
                  <MenuItem value="new">Новая</MenuItem>
                  <MenuItem value="planned">Запланирована</MenuItem>
                  <MenuItem value="in_progress">В обработке</MenuItem>
                  <MenuItem value="completed">Завершена</MenuItem>
                  <MenuItem value="cancelled">Отменена</MenuItem>
                </TextField>
              </Box>
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2.5, pt: 1 }}>
            <Button
              type="submit"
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
        </form>
      </Dialog>
    </Box>
  );
}
