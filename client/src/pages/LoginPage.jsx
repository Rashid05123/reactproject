import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Container, TextField, Typography, Paper } from '@mui/material';
import { useAuth } from '../context/AuthContext.jsx';

function LogoMark() {
  // Используем реальный логотип, положенный в public, например /logo-clean-city.png
  return (
    <Box sx={{ mb: 3, display: 'flex', justifyContent: 'center' }}>
      <Box
        component="img"
        src="/logo-clean-city.png"
        alt="ООО «Чистый Город»"
        sx={{ width: 140, height: 'auto' }}
      />
    </Box>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'dispatcher') navigate('/dispatcher');
      else if (user.role === 'driver') navigate('/driver');
      else navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Ошибка входа');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        width: '100vw', // важно, чтобы flex-контейнер занимал всю ширину экрана
        alignItems: 'center', // по вертикали
        justifyContent: 'center', // по горизонтали
        bgcolor: '#f7f7f7',
        px: 2,
      }}
    >
      <Paper
        elevation={1}
        sx={{
          width: 420,
          maxWidth: '100%',
          px: 6,
          py: 6,
          textAlign: 'center',
        }}
      >
        <LogoMark />
        <Typography variant="h5" sx={{ fontWeight: 500, mb: 1 }}>
          ООО «Чистый Город»
        </Typography>
        <Typography variant="body2" sx={{ mb: 4, color: 'text.secondary' }}>
          Система управления вывозом отходов
        </Typography>

        <Box
          component="form"
          onSubmit={handleSubmit}
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
            textAlign: 'left',
          }}
        >
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            fullWidth
            size="small"
          />
          <TextField
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            fullWidth
            size="small"
          />
          {error && (
            <Typography color="error" variant="body2">
              {error}
            </Typography>
          )}
          <Button
            type="submit"
            disabled={submitting}
            fullWidth
            sx={{
              mt: 1,
              py: 1.2,
              bgcolor: '#000',
              color: '#fff',
              fontWeight: 500,
              '&:hover': {
                bgcolor: '#333',
              },
            }}
          >
            {submitting ? 'Вход...' : 'Войти'}
          </Button>
        </Box>

        <Typography
          variant="caption"
          sx={{ display: 'block', mt: 4, color: 'text.secondary' }}
        >
          Тестовые данные: admin@clean.city · dispatcher@clean.city · driver1@clean.city
        </Typography>
      </Paper>
    </Box>
  );
}

