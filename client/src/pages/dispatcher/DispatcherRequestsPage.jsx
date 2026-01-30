import { useEffect, useState } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import {
  Box,
  TextField,
  Typography,
  InputAdornment,
  Pagination,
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
    new: 'Новая',
    planned: 'Запланирована',
    in_progress: 'В обработке',
    completed: 'Завершена',
    cancelled: 'Отменена',
  };
  return statusMap[status] || status;
};

export default function DispatcherRequestsPage() {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const authHeaders = { Authorization: `Bearer ${token}` };

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://localhost:4000/api/requests/list', {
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

  // Фильтрация по поисковому запросу (клиентская фильтрация для быстрого поиска)
  const filteredRows = rows.filter((row) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      (row.client_name || '').toLowerCase().includes(searchLower) ||
      (row.waste_type_name || '').toLowerCase().includes(searchLower) ||
      (row.address || '').toLowerCase().includes(searchLower) ||
      (row.status || '').toLowerCase().includes(searchLower)
    );
  });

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
      editable: false,
    },
    {
      field: 'volume',
      headerName: 'Объём (м³)',
      flex: 0.7,
      minWidth: 100,
      maxWidth: 140,
      type: 'number',
      editable: false,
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
          Заявки
        </Typography>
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

