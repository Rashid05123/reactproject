import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import db from './db.js';
import { authRequired, requireRole, signToken } from './middleware/auth.js';
import bcrypt from 'bcryptjs';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

// Healthcheck
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// ----- AUTH -----

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email и пароль обязательны' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user) {
    return res.status(401).json({ message: 'Неверный email или пароль' });
  }

  const ok = bcrypt.compareSync(password, user.password_hash);

  if (!ok) {
    return res.status(401).json({ message: 'Неверный email или пароль' });
  }

  const token = signToken(user);

  // Можно использовать httpOnly cookie, но для простоты вернем токен в теле
  return res.json({ token, user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role } });
});

app.get('/api/auth/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

// ----- GENERIC HELPERS -----

function buildCrudRoutes({ basePath, table, requireRoles = ['admin'] }) {
  const router = express.Router();

  // List with basic pagination
  router.get('/', authRequired, requireRole(...requireRoles), (req, res) => {
    const { page = 1, pageSize = 20 } = req.query;
    const limit = Number(pageSize);
    const offset = (Number(page) - 1) * limit;

    const rows = db
      .prepare(`SELECT * FROM ${table} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(limit, offset);
    const total = db.prepare(`SELECT COUNT(*) as cnt FROM ${table}`).get().cnt;
    res.json({ data: rows, total });
  });

  router.get('/:id', authRequired, requireRole(...requireRoles), (req, res) => {
    const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    if (!row) return res.status(404).json({ message: 'Не найдено' });
    res.json(row);
  });

  router.post('/', authRequired, requireRole(...requireRoles), (req, res) => {
    const keys = Object.keys(req.body);
    const values = Object.values(req.body);
    if (!keys.length) return res.status(400).json({ message: 'Пустое тело' });

    const placeholders = keys.map(() => '?').join(',');
    const stmt = db.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`);
    const info = stmt.run(...values);
    const created = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(info.lastInsertRowid);
    res.status(201).json(created);
  });

  router.put('/:id', authRequired, requireRole(...requireRoles), (req, res) => {
    const keys = Object.keys(req.body);
    const values = Object.values(req.body);
    if (!keys.length) return res.status(400).json({ message: 'Пустое тело' });

    const assignments = keys.map((k) => `${k} = ?`).join(',');
    const stmt = db.prepare(`UPDATE ${table} SET ${assignments} WHERE id = ?`);
    const info = stmt.run(...values, req.params.id);
    if (info.changes === 0) return res.status(404).json({ message: 'Не найдено' });
    const updated = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(req.params.id);
    res.json(updated);
  });

  router.delete('/:id', authRequired, requireRole(...requireRoles), (req, res) => {
    const stmt = db.prepare(`DELETE FROM ${table} WHERE id = ?`);
    const info = stmt.run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ message: 'Не найдено' });
    res.status(204).send();
  });

  app.use(`/api/${basePath}`, router);
}

// CRUD маршруты
buildCrudRoutes({ basePath: 'users', table: 'users', requireRoles: ['admin'] });
buildCrudRoutes({ basePath: 'clients', table: 'clients', requireRoles: ['admin', 'dispatcher'] });
buildCrudRoutes({ basePath: 'waste-types', table: 'waste_types', requireRoles: ['admin'] });
buildCrudRoutes({ basePath: 'vehicles', table: 'vehicles', requireRoles: ['admin', 'dispatcher'] });
buildCrudRoutes({ basePath: 'drivers', table: 'drivers', requireRoles: ['admin', 'dispatcher'] });
// Специальный эндпоинт для списка заявок с JOIN (для админки) - должен быть ПЕРЕД buildCrudRoutes
app.get('/api/requests/list', authRequired, requireRole('admin', 'dispatcher'), (req, res) => {
  const { page = 1, pageSize = 20 } = req.query;
  const limit = Number(pageSize);
  const offset = (Number(page) - 1) * limit;

  try {
    const rows = db
      .prepare(
        `SELECT r.*, c.name as client_name, wt.name as waste_type_name
         FROM requests r
         JOIN clients c ON c.id = r.client_id
         JOIN waste_types wt ON wt.id = r.waste_type_id
         ORDER BY r.id DESC LIMIT ? OFFSET ?`,
      )
      .all(limit, offset);
    const total = db.prepare('SELECT COUNT(*) as cnt FROM requests').get().cnt;
    res.json({ data: rows, total });
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ message: 'Ошибка при загрузке заявок', error: error.message });
  }
});

buildCrudRoutes({ basePath: 'requests', table: 'requests', requireRoles: ['admin', 'dispatcher'] });
// Специальный эндпоинт для списка маршрутов с JOIN (для админки)
app.get('/api/routes/list', authRequired, requireRole('admin', 'dispatcher'), (req, res) => {
  const { page = 1, pageSize = 20 } = req.query;
  const limit = Number(pageSize);
  const offset = (Number(page) - 1) * limit;

  try {
    const rows = db
      .prepare(
        `SELECT r.*, 
                v.plate_number as vehicle_plate,
                d.full_name as driver_name
         FROM routes r
         LEFT JOIN vehicles v ON v.id = r.vehicle_id
         LEFT JOIN drivers d ON d.id = r.driver_id
         ORDER BY r.id DESC LIMIT ? OFFSET ?`,
      )
      .all(limit, offset);
    
    // Получаем заявки для каждого маршрута
    const processedRows = rows.map((row) => {
      const requests = db
        .prepare(
          `SELECT request_id, execution_order, completed 
           FROM route_requests 
           WHERE route_id = ? 
           ORDER BY execution_order ASC`,
        )
        .all(row.id);
      return {
        ...row,
        requests,
      };
    });
    
    const total = db.prepare('SELECT COUNT(*) as cnt FROM routes').get().cnt;
    res.json({ data: processedRows, total });
  } catch (error) {
    console.error('Error fetching routes list:', error);
    res.status(500).json({ message: 'Ошибка при получении списка маршрутов', error: error.message });
  }
});

buildCrudRoutes({ basePath: 'routes', table: 'routes', requireRoles: ['admin', 'dispatcher'] });
// Специальный эндпоинт для списка платежей с JOIN (для админки)
app.get('/api/payments/list', authRequired, requireRole('admin'), (req, res) => {
  const { page = 1, pageSize = 20 } = req.query;
  const limit = Number(pageSize);
  const offset = (Number(page) - 1) * limit;

  try {
    const rows = db
      .prepare(
        `SELECT p.*, c.name as client_name
         FROM payments p
         LEFT JOIN clients c ON c.id = p.client_id
         ORDER BY p.id DESC LIMIT ? OFFSET ?`,
      )
      .all(limit, offset);
    const total = db.prepare('SELECT COUNT(*) as cnt FROM payments').get().cnt;
    res.json({ data: rows, total });
  } catch (error) {
    console.error('Error fetching payments list:', error);
    res.status(500).json({ message: 'Ошибка при получении списка платежей', error: error.message });
  }
});

buildCrudRoutes({ basePath: 'payments', table: 'payments', requireRoles: ['admin'] });
buildCrudRoutes({ basePath: 'notifications', table: 'notifications', requireRoles: ['admin', 'dispatcher', 'driver'] });

// ----- МАРШРУТЫ С ПРОВЕРКОЙ ВМЕСТИМОСТИ -----

// Создание маршрута с заявками и проверкой вместимости автомобиля
app.post('/api/routes/create-with-requests', authRequired, requireRole('admin', 'dispatcher'), (req, res) => {
  const { route_date, vehicle_id, driver_id, requests } = req.body;
  if (!route_date || !vehicle_id || !driver_id || !Array.isArray(requests) || requests.length === 0) {
    return res.status(400).json({ message: 'Необходимо указать дату, автомобиль, водителя и заявки' });
  }

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) return res.status(400).json({ message: 'Автомобиль не найден' });

  // Суммируем объём выбранных заявок
  const placeholders = requests.map(() => '?').join(',');
  const volumesRows = db
    .prepare(`SELECT id, volume FROM requests WHERE id IN (${placeholders})`)
    .all(...requests.map((r) => r.request_id));

  const totalVolume = volumesRows.reduce((sum, r) => sum + (r.volume || 0), 0);
  if (totalVolume > vehicle.capacity) {
    return res
      .status(400)
      .json({ message: `Общий объём заявок (${totalVolume} м³) превышает вместимость автомобиля (${vehicle.capacity} м³)` });
  }

  const insertRoute = db.prepare(
    'INSERT INTO routes (route_date, vehicle_id, driver_id, status) VALUES (?, ?, ?, ?)',
  );
  const insertRouteRequest = db.prepare(
    'INSERT INTO route_requests (route_id, request_id, execution_order) VALUES (?, ?, ?)',
  );

  const transaction = db.transaction(() => {
    const info = insertRoute.run(route_date, vehicle_id, driver_id, 'planned');
    const routeId = info.lastInsertRowid;

    for (const item of requests) {
      insertRouteRequest.run(routeId, item.request_id, item.execution_order);
    }
    return routeId;
  });

  try {
    const routeId = transaction();
    const created = db.prepare('SELECT * FROM routes WHERE id = ?').get(routeId);
    res.status(201).json({ ...created, totalVolume });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: 'Ошибка создания маршрута' });
  }
});

// ----- УВЕДОМЛЕНИЯ -----

// Отправка уведомления пользователю или по роли
app.post('/api/notifications/send', authRequired, requireRole('admin', 'dispatcher'), (req, res) => {
  try {
    console.log('=== Notification send request ===');
    console.log('Request body:', req.body);
    console.log('User:', req.user);
    
    const { to_user_id, to_role, message } = req.body;
    
    if (!req.user || !req.user.id) {
      console.error('User not authenticated');
      return res.status(401).json({ message: 'Пользователь не авторизован' });
    }
    
    if (!message || !message.trim()) {
      console.error('Message is empty');
      return res.status(400).json({ message: 'Сообщение обязательно' });
    }
    
    // Проверяем наличие получателя (может быть undefined, если поле не отправлено)
    const hasUserId = to_user_id !== null && to_user_id !== undefined && to_user_id !== '';
    const hasRole = to_role !== null && to_role !== undefined && to_role !== '';
    
    if (!hasUserId && !hasRole) {
      console.error('No recipient specified');
      return res.status(400).json({ message: 'Укажите получателя (пользователь или роль)' });
    }

    // Преобразуем to_user_id в число, если он передан
    let userId = null;
    if (hasUserId) {
      userId = typeof to_user_id === 'string' ? parseInt(to_user_id, 10) : to_user_id;
      if (isNaN(userId)) {
        console.error('Invalid user ID:', to_user_id);
        return res.status(400).json({ message: 'Неверный ID пользователя' });
      }
      
      // Проверяем, что пользователь существует
      const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
      if (!user) {
        console.error('User not found:', userId);
        return res.status(400).json({ message: 'Пользователь не найден' });
      }
    }

    // Проверяем, что роль валидна
    let roleValue = null;
    if (hasRole) {
      if (!['admin', 'dispatcher', 'driver'].includes(to_role)) {
        console.error('Invalid role:', to_role);
        return res.status(400).json({ message: 'Неверная роль' });
      }
      roleValue = to_role;
    }

    // Проверяем, что from_user_id существует
    const fromUser = db.prepare('SELECT id FROM users WHERE id = ?').get(req.user.id);
    if (!fromUser) {
      console.error('From user not found:', req.user.id);
      return res.status(400).json({ message: 'Отправитель не найден' });
    }

    console.log('Inserting notification:', {
      from_user_id: req.user.id,
      to_user_id: userId,
      to_role: roleValue,
      message: message.trim(),
    });

    try {
      // Используем явные NULL значения вместо undefined
      const fromUserId = req.user.id;
      const toUserId = userId !== null && userId !== undefined ? userId : null;
      const toRole = roleValue !== null && roleValue !== undefined ? roleValue : null;
      const messageText = message.trim();

      console.log('Values to insert:', { fromUserId, toUserId, toRole, messageText });

      const stmt = db.prepare(
        'INSERT INTO notifications (from_user_id, to_user_id, to_role, message) VALUES (?, ?, ?, ?)',
      );
      const info = stmt.run(fromUserId, toUserId, toRole, messageText);
      console.log('Insert result:', info);
      
      const created = db.prepare('SELECT * FROM notifications WHERE id = ?').get(info.lastInsertRowid);
      console.log('Notification created successfully:', created);
      res.status(201).json(created);
    } catch (dbError) {
      console.error('Database error:', dbError);
      console.error('Database error message:', dbError.message);
      console.error('Database error code:', dbError.code);
      console.error('Database error stack:', dbError.stack);
      throw dbError; // Пробрасываем ошибку дальше, чтобы она попала в общий catch
    }
  } catch (error) {
    console.error('Error sending notification:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Ошибка при отправке уведомления', error: error.message });
  }
});

// Мои уведомления
app.get('/api/notifications/my', authRequired, (req, res) => {
  const rows = db
    .prepare(
      `SELECT * FROM notifications
       WHERE (to_user_id = ?)
          OR (to_user_id IS NULL AND to_role = ?)
       ORDER BY sent_at DESC`,
    )
    .all(req.user.id, req.user.role);
  res.json(rows);
});

// Пометить уведомление прочитанным
app.post('/api/notifications/:id/read', authRequired, (req, res) => {
  const stmt = db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?');
  const info = stmt.run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ message: 'Не найдено' });
  res.json({ success: true });
});

// ----- API ДЛЯ ВОДИТЕЛЕЙ -----

// Маршруты на сегодня для текущего водителя
app.get('/api/driver/today-routes', authRequired, requireRole('driver'), (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  // Находим водителя по full_name пользователя
  const user = db.prepare('SELECT full_name FROM users WHERE id = ?').get(req.user.id);
  if (!user || !user.full_name) {
    return res.json([]);
  }
  const driver = db.prepare('SELECT id FROM drivers WHERE full_name = ?').get(user.full_name);
  if (!driver) {
    return res.json([]);
  }
  // Показываем маршруты на сегодня и будущие (или все маршруты, если нет на сегодня)
  const rows = db
    .prepare(
      `SELECT r.*, v.plate_number as vehicle_plate
       FROM routes r
       LEFT JOIN vehicles v ON v.id = r.vehicle_id
       WHERE r.driver_id = ? AND r.route_date >= ?
       ORDER BY r.route_date ASC, r.id ASC
       LIMIT 1`,
    )
    .all(driver.id, today);
  
  // Если нет маршрутов на сегодня и будущие, показываем последний маршрут
  if (rows.length === 0) {
    const lastRoute = db
      .prepare(
        `SELECT r.*, v.plate_number as vehicle_plate
         FROM routes r
         LEFT JOIN vehicles v ON v.id = r.vehicle_id
         WHERE r.driver_id = ?
         ORDER BY r.route_date DESC, r.id DESC
         LIMIT 1`,
      )
      .get(driver.id);
    if (lastRoute) {
      return res.json([lastRoute]);
    }
  }
  
  res.json(rows);
});

// Получение всех маршрутов водителя с информацией о прогрессе
app.get('/api/driver/all-routes', authRequired, requireRole('driver'), (req, res) => {
  try {
    // Находим водителя по full_name пользователя
    const user = db.prepare('SELECT full_name FROM users WHERE id = ?').get(req.user.id);
    if (!user || !user.full_name) {
      console.log('User not found or no full_name:', req.user.id);
      return res.json([]);
    }
    const driver = db.prepare('SELECT id FROM drivers WHERE full_name = ?').get(user.full_name);
    if (!driver) {
      console.log('Driver not found for user:', user.full_name);
      return res.json([]);
    }
    
    console.log('Driver ID:', driver.id);
    console.log('User full_name:', user.full_name);
    
    // Проверяем все маршруты в базе
    const allRoutes = db.prepare('SELECT * FROM routes').all();
    console.log('All routes in DB:', allRoutes.length);
    allRoutes.forEach((r) => {
      console.log(`Route ${r.id}: driver_id=${r.driver_id}, date=${r.route_date}, status=${r.status}`);
    });
    
    // Получаем все маршруты водителя
    const routes = db
      .prepare(
        `SELECT r.*, v.plate_number as vehicle_plate
         FROM routes r
         LEFT JOIN vehicles v ON v.id = r.vehicle_id
         WHERE r.driver_id = ?
         ORDER BY r.route_date DESC, r.id DESC`,
      )
      .all(driver.id);
    
    console.log('Routes found for driver:', routes.length);
  
  // Для каждого маршрута получаем информацию о заявках
  const routesWithProgress = routes.map((route) => {
    const requests = db
      .prepare(
        `SELECT id, completed 
         FROM route_requests 
         WHERE route_id = ?`,
      )
      .all(route.id);
    
    const totalRequests = requests.length;
    const completedRequests = requests.filter((r) => r.completed === 1).length;
    
    // Определяем статус маршрута
    let status = 'planned';
    if (route.status === 'completed' || completedRequests === totalRequests) {
      status = 'completed';
    } else if (route.status === 'in_progress' || completedRequests > 0) {
      status = 'in_progress';
    }
    
    return {
      ...route,
      totalRequests,
      completedRequests,
      status,
    };
  });
  
  console.log('Routes with progress:', routesWithProgress.length);
  res.json(routesWithProgress);
  } catch (error) {
    console.error('Error in /api/driver/all-routes:', error);
    res.status(500).json({ message: 'Ошибка при получении маршрутов', error: error.message });
  }
});

// Задания (заявки) по маршруту для водителя
app.get('/api/driver/routes/:id/requests', authRequired, requireRole('driver'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT rr.*, r.address, r.volume, r.status as request_status, c.name as client_name, wt.name as waste_type_name
       FROM route_requests rr
       JOIN requests r ON r.id = rr.request_id
       JOIN clients c ON c.id = r.client_id
       LEFT JOIN waste_types wt ON wt.id = r.waste_type_id
       WHERE rr.route_id = ?
       ORDER BY rr.execution_order ASC`,
    )
    .all(req.params.id);
  res.json(rows);
});

// Отметка выполнения заявки или описание проблемы
app.post('/api/driver/route-requests/:id/complete', authRequired, requireRole('driver'), (req, res) => {
  const { completed, issue_description } = req.body;
  const now = new Date().toISOString();
  const stmt = db.prepare(
    'UPDATE route_requests SET completed = ?, issue_description = ?, completed_at = ? WHERE id = ?',
  );
  const info = stmt.run(completed ? 1 : 0, issue_description || null, now, req.params.id);
  if (info.changes === 0) return res.status(404).json({ message: 'Не найдено' });
  const updated = db.prepare('SELECT * FROM route_requests WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// ----- ОТЧЁТЫ -----

import PdfPrinter from 'pdfmake';

// Функция для форматирования даты
function formatDate(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Генерация PDF отчёта
app.post('/api/reports/requests', authRequired, requireRole('admin'), async (req, res) => {
  const { from, to, includeVolume, includeRevenue, includeVehicleLoad } = req.body;
  if (!from || !to) return res.status(400).json({ message: 'Укажите период (from, to)' });

  try {
    // Получаем данные за период
    const requests = db
      .prepare(
        `SELECT r.id, r.address, r.volume, r.status, r.requested_date, r.planned_date,
                c.name as client_name,
                wt.name as waste_type_name
         FROM requests r
         JOIN clients c ON c.id = r.client_id
         JOIN waste_types wt ON wt.id = r.waste_type_id
         WHERE r.planned_date BETWEEN ? AND ?
         ORDER BY r.planned_date ASC`,
      )
      .all(from, to);

    // Получаем платежи за период
    const payments = db
      .prepare(
        `SELECT p.amount, p.payment_date, c.name as client_name
         FROM payments p
         JOIN clients c ON c.id = p.client_id
         WHERE p.payment_date BETWEEN ? AND ?
         ORDER BY p.payment_date ASC`,
      )
      .all(from, to);

    // Получаем маршруты за период
    const routes = db
      .prepare(
        `SELECT r.id, r.route_date, v.capacity, v.plate_number
         FROM routes r
         LEFT JOIN vehicles v ON v.id = r.vehicle_id
         WHERE r.route_date BETWEEN ? AND ?
         ORDER BY r.route_date ASC`,
      )
      .all(from, to);

    // Подсчитываем статистику
    const totalVolume = requests.reduce((sum, r) => sum + (r.volume || 0), 0);
    const totalRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    
    // Подсчитываем загрузку транспорта (сумма объёмов заявок в маршрутах / сумма вместимости машин)
    let totalRouteVolume = 0;
    let totalCapacity = 0;
    routes.forEach((route) => {
      if (route.capacity) {
        const routeRequests = db
          .prepare(
            `SELECT r.volume
             FROM route_requests rr
             JOIN requests r ON r.id = rr.request_id
             WHERE rr.route_id = ?`,
          )
          .all(route.id);
        const routeVolume = routeRequests.reduce((sum, r) => sum + (r.volume || 0), 0);
        totalRouteVolume += routeVolume;
        totalCapacity += route.capacity || 0;
      }
    });
    const vehicleLoad = totalCapacity > 0 ? Math.round((totalRouteVolume / totalCapacity) * 100) : 0;

    // Формируем содержимое PDF
    const docDefinition = {
      content: [
        { text: 'Отчёт', style: 'header', alignment: 'center', margin: [0, 0, 0, 20] },
        { text: `Период: ${formatDate(from)} - ${formatDate(to)}`, style: 'subheader', margin: [0, 0, 0, 20] },
        ...(includeVolume
          ? [
              {
                text: 'Объём вывезенных отходов',
                style: 'sectionHeader',
                margin: [0, 20, 0, 10],
              },
              {
                text: `Общий объём: ${totalVolume.toFixed(2)} м³`,
                margin: [0, 0, 0, 10],
              },
              {
                table: {
                  headerRows: 1,
                  widths: ['*', '*', '*', '*', '*'],
                  body: [
                    ['ID', 'Клиент', 'Адрес', 'Объём (м³)', 'Дата'],
                    ...(requests.length > 0
                      ? requests.map((r) => [
                          r.id.toString(),
                          r.client_name || '',
                          r.address || '',
                          (r.volume || 0).toFixed(2),
                          formatDate(r.planned_date),
                        ])
                      : [['Нет данных', '', '', '', '']]),
                  ],
                },
                margin: [0, 0, 0, 20],
              },
            ]
          : []),
        ...(includeRevenue
          ? [
              {
                text: 'Доходы по клиентам',
                style: 'sectionHeader',
                margin: [0, 20, 0, 10],
              },
              {
                text: `Общая сумма: ${totalRevenue.toLocaleString('ru-RU')} ₽`,
                margin: [0, 0, 0, 10],
              },
              {
                table: {
                  headerRows: 1,
                  widths: ['*', '*', '*'],
                  body: [
                    ['Клиент', 'Сумма (₽)', 'Дата оплаты'],
                    ...(payments.length > 0
                      ? payments.map((p) => [
                          p.client_name || '',
                          (p.amount || 0).toLocaleString('ru-RU'),
                          formatDate(p.payment_date),
                        ])
                      : [['Нет данных', '', '']]),
                  ],
                },
                margin: [0, 0, 0, 20],
              },
            ]
          : []),
        ...(includeVehicleLoad
          ? [
              {
                text: 'Загрузка машин',
                style: 'sectionHeader',
                margin: [0, 20, 0, 10],
              },
              {
                text: `Общая загрузка: ${vehicleLoad}%`,
                margin: [0, 0, 0, 10],
              },
              {
                table: {
                  headerRows: 1,
                  widths: ['*', '*', '*'],
                  body: [
                    ['Дата', 'Госномер', 'Вместимость (м³)'],
                    ...(routes.length > 0
                      ? routes.map((r) => [
                          formatDate(r.route_date),
                          r.plate_number || '-',
                          (r.capacity || 0).toString(),
                        ])
                      : [['Нет данных', '', '']]),
                  ],
                },
                margin: [0, 0, 0, 20],
              },
            ]
          : []),
      ],
      styles: {
        header: {
          fontSize: 24,
          bold: true,
        },
        subheader: {
          fontSize: 14,
          bold: true,
        },
        sectionHeader: {
          fontSize: 16,
          bold: true,
        },
      },
      defaultStyle: {
        fontSize: 10,
        font: 'Roboto',
      },
    };

    // Создаём PDF с встроенными шрифтами (используем стандартные шрифты)
    const fonts = {
      Roboto: {
        normal: 'Helvetica',
        bold: 'Helvetica-Bold',
        italics: 'Helvetica-Oblique',
        bolditalics: 'Helvetica-BoldOblique',
      },
    };

    const printer = new PdfPrinter(fonts);
    const pdfDoc = printer.createPdfKitDocument(docDefinition);

    // Отправляем PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="отчет_${from}_${to}.pdf"`);

    pdfDoc.pipe(res);
    pdfDoc.end();
  } catch (error) {
    console.error('Error generating PDF:', error);
    res.status(500).json({ message: 'Ошибка при генерации PDF', error: error.message });
  }
});

// Получение статистики за текущий месяц
app.get('/api/reports/stats', authRequired, requireRole('admin'), (req, res) => {
  try {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);

    // Объём вывезенных отходов за месяц
    const volumeResult = db
      .prepare(
        `SELECT COALESCE(SUM(r.volume), 0) as total_volume
         FROM requests r
         WHERE r.planned_date BETWEEN ? AND ?`,
      )
      .get(firstDay, lastDay);
    const volume = Math.round(volumeResult.total_volume || 0);

    // Доходы за месяц
    const revenueResult = db
      .prepare(
        `SELECT COALESCE(SUM(p.amount), 0) as total_revenue
         FROM payments p
         WHERE p.payment_date BETWEEN ? AND ?`,
      )
      .get(firstDay, lastDay);
    const revenue = Math.round(revenueResult.total_revenue || 0);

    // Загрузка транспорта
    const routes = db
      .prepare(
        `SELECT r.id, v.capacity
         FROM routes r
         LEFT JOIN vehicles v ON v.id = r.vehicle_id
         WHERE r.route_date BETWEEN ? AND ?`,
      )
      .all(firstDay, lastDay);

    let totalRouteVolume = 0;
    let totalCapacity = 0;
    routes.forEach((route) => {
      if (route.capacity) {
        const routeRequests = db
          .prepare(
            `SELECT r.volume
             FROM route_requests rr
             JOIN requests r ON r.id = rr.request_id
             WHERE rr.route_id = ?`,
          )
          .all(route.id);
        const routeVolume = routeRequests.reduce((sum, r) => sum + (r.volume || 0), 0);
        totalRouteVolume += routeVolume;
        totalCapacity += route.capacity || 0;
      }
    });
    const vehicleLoad = totalCapacity > 0 ? Math.round((totalRouteVolume / totalCapacity) * 100) : 0;

    res.json({
      volume,
      revenue,
      vehicleLoad,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Ошибка при получении статистики', error: error.message });
  }
});

// Пример спец-эндпоинта: заявки по маршруту
app.get('/api/routes/:id/requests', authRequired, requireRole('admin', 'dispatcher', 'driver'), (req, res) => {
  const rows = db
    .prepare(
      `SELECT rr.*, r.address, r.status as request_status 
       FROM route_requests rr 
       JOIN requests r ON r.id = rr.request_id
       WHERE rr.route_id = ?
       ORDER BY rr.execution_order ASC`,
    )
    .all(req.params.id);
  res.json(rows);
});

// Старт сервера
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});


