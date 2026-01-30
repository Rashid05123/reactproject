import { Box, Typography } from '@mui/material';

export default function StubPage({ title }) {
  return (
    <Box>
      <Typography variant="h6" sx={{ fontWeight: 500, mb: 2 }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Раздел в разработке. Основная логика уже реализована на бэкенде, интерфейс будет доработан.
      </Typography>
    </Box>
  );
}





