import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import url from 'url';
import bcrypt from 'bcryptjs';

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'data', 'database.sqlite');
const sqlInitPath = path.join(__dirname, '..', 'database.sql');

// Ensure data directory exists
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

// Initialize schema from SQL file
const initSql = fs.readFileSync(sqlInitPath, 'utf-8');
db.exec(initSql);

// Ensure new columns exist when schema evolves
try {
  db.prepare('ALTER TABLE users ADD COLUMN phone TEXT').run();
} catch (e) {
  // ignore if column already exists
}
try {
  db.prepare("ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'").run();
} catch (e) {
  // ignore if column already exists
}
try {
  db.prepare('ALTER TABLE waste_types ADD COLUMN code TEXT').run();
} catch (e) {
  // ignore if column already exists
}
try {
  db.prepare('ALTER TABLE vehicles ADD COLUMN weight_capacity_tons REAL').run();
} catch (e) {
  // ignore if column already exists
}
try {
  db.prepare("ALTER TABLE drivers ADD COLUMN status TEXT DEFAULT 'available'").run();
} catch (e) {
  // ignore if column already exists
}
try {
  db.prepare("ALTER TABLE payments ADD COLUMN payment_method TEXT DEFAULT 'cash'").run();
} catch (e) {
  // ignore if column already exists
}

// Seed default users with real hashed passwords
function seedUsers() {
  // Сначала удаляем уведомления (они ссылаются на users), затем пользователей
  // чтобы гарантировать ровно 3 записи без нарушения внешних ключей
  db.prepare('DELETE FROM notifications').run();
  db.prepare('DELETE FROM users').run();

  const users = [
    {
      email: 'admin@clean.city',
      full_name: 'Иванов Иван Иванович',
      role: 'admin',
      password: 'Admin123!',
      phone: '+7 (999) 123-45-67',
      status: 'active',
    },
    {
      email: 'dispatcher@clean.city',
      full_name: 'Петрова Анна Сергеевна',
      role: 'dispatcher',
      password: 'Disp123!',
      phone: '+7 (999) 234-56-78',
      status: 'active',
    },
    {
      email: 'driver1@clean.city',
      full_name: 'Сидоров Пётр Николаевич',
      role: 'driver',
      password: 'Driver123!',
      phone: '+7 (999) 345-67-89',
      status: 'active',
    },
  ];

  const insert = db.prepare(
    'INSERT INTO users (email, password_hash, full_name, role, phone, status, created_at) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
  );

  db.transaction(() => {
    for (const u of users) {
      const hash = bcrypt.hashSync(u.password, 10);
      insert.run(u.email, hash, u.full_name, u.role, u.phone, u.status);
    }
  })();
}

function seedDemoData() {
  // Не перезаписываем, если данные уже есть
  const clientCount = db.prepare('SELECT COUNT(*) as c FROM clients').get().c;
  if (clientCount > 0) return;

  const insertClient = db.prepare(
    'INSERT INTO clients (name, contact_person, phone, email, legal_address, actual_address, contract_number, contract_date, tariff, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  );
  const insertWasteType = db.prepare('INSERT INTO waste_types (name, code, unit, price_per_unit) VALUES (?, ?, ?, ?)');
  const insertVehicle = db.prepare(
    'INSERT INTO vehicles (plate_number, model, capacity, weight_capacity_tons, status) VALUES (?, ?, ?, ?, ?)',
  );
  const insertDriver = db.prepare(
    'INSERT INTO drivers (full_name, phone, license_number, current_vehicle_id, status) VALUES (?, ?, ?, ?, ?)',
  );
  const insertRequest = db.prepare(
    'INSERT INTO requests (client_id, address, waste_type_id, volume, requested_date, planned_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  const insertRoute = db.prepare(
    'INSERT INTO routes (route_date, vehicle_id, driver_id, status) VALUES (?, ?, ?, ?)',
  );
  const insertRouteRequest = db.prepare(
    'INSERT INTO route_requests (route_id, request_id, execution_order, completed) VALUES (?, ?, ?, ?)',
  );
  const insertPayment = db.prepare(
    'INSERT INTO payments (client_id, request_id, amount, payment_date, description, payment_method) VALUES (?, ?, ?, ?, ?, ?)',
  );
  const insertNotification = db.prepare(
    'INSERT INTO notifications (from_user_id, to_role, message) VALUES (?, ?, ?)',
  );

  db.transaction(() => {
    // Клиенты
    insertClient.run(
      'ООО "Рога и Копыта"',
      'Иванов Иван Петрович',
      '+7 (495) 111-22-33',
      'info@rogaikopyta.ru',
      'г. Москва, ул. Ленина, д. 1',
      'г. Москва, ул. Ленина, д. 1',
      '№ 001/2025',
      '2025-01-10',
      1500,
      'active',
    );
    insertClient.run(
      'ИП "Васильев М.П."',
      'Васильев Михаил Павлович',
      '+7 (495) 222-33-44',
      'vasilev@mail.ru',
      'г. Москва, пр. Мира, д. 15',
      'г. Москва, пр. Мира, д. 15',
      '№ 002/2025',
      '2025-02-05',
      2200,
      'active',
    );

    // Типы отходов
    insertWasteType.run('ТБО (Твёрдые бытовые отходы)', '73110001304', 'м³', 500);
    insertWasteType.run('Строительный мусор', '89000001395', 'м³', 700);
    insertWasteType.run('Садовый мусор', '97000000000', 'м³', 400);

    // Транспорт
    insertVehicle.run('A123BC777', 'КАМАЗ', 20, 5, 'free');
    insertVehicle.run('K456MH199', 'МАЗ', 30, 7, 'on_route');
    insertVehicle.run('P789ОП50', 'Газель', 12, 3, 'maintenance');

    const vehicle1Id = db.prepare('SELECT id FROM vehicles WHERE plate_number = ?').get('A123BC777').id;
    const vehicle2Id = db.prepare('SELECT id FROM vehicles WHERE plate_number = ?').get('K456MH199').id;

    // Водители
    insertDriver.run('Сидоров Пётр Николаевич', '+7 (999) 345-67-89', '77 11 234567', vehicle1Id, 'available');
    insertDriver.run('Михайлов Сергей Иванович', '+7 (999) 456-78-90', '77 22 345678', vehicle2Id, 'on_route');
    insertDriver.run('Николаев Андрей Петрович', '+7 (999) 567-89-01', '77 33 456789', null, 'vacation');

    const client1Id = db.prepare('SELECT id FROM clients WHERE name LIKE ?').get('%Рога и Копыта%').id;
    const client2Id = db.prepare('SELECT id FROM clients WHERE name LIKE ?').get('%Васильев%').id;
    const tboId = db.prepare('SELECT id FROM waste_types WHERE name LIKE ?').get('ТБО%').id;
    const buildId = db.prepare('SELECT id FROM waste_types WHERE name LIKE ?').get('Строительный%').id;

    // Заявки
    insertRequest.run(
      client1Id,
      'г. Москва, ул. Ленина, д. 1',
      buildId,
      15,
      '2026-01-20',
      '2026-01-28',
      'new',
    );
    insertRequest.run(
      client2Id,
      'г. Москва, пр. Мира, д. 15',
      tboId,
      8,
      '2026-01-21',
      '2026-01-29',
      'in_progress',
    );

    const req1Id = db
      .prepare('SELECT id FROM requests WHERE client_id = ? ORDER BY id LIMIT 1')
      .get(client1Id).id;
    const req2Id = db
      .prepare('SELECT id FROM requests WHERE client_id = ? ORDER BY id LIMIT 1')
      .get(client2Id).id;

    const driver1Id = db
      .prepare('SELECT id FROM drivers WHERE full_name = ?')
      .get('Сидоров Пётр Николаевич').id;
    const driver2Id = db
      .prepare('SELECT id FROM drivers WHERE full_name = ?')
      .get('Михайлов Сергей Иванович').id;

    // Маршруты
    insertRoute.run('2026-01-28', vehicle1Id, driver1Id, 'planned');
    insertRoute.run('2026-01-29', vehicle2Id, driver2Id, 'in_progress');

    const route1Id = db
      .prepare('SELECT id FROM routes WHERE route_date = ? AND vehicle_id = ?')
      .get('2026-01-28', vehicle1Id).id;
    const route2Id = db
      .prepare('SELECT id FROM routes WHERE route_date = ? AND vehicle_id = ?')
      .get('2026-01-29', vehicle2Id).id;

    insertRouteRequest.run(route1Id, req1Id, 1, 0);
    insertRouteRequest.run(route1Id, req2Id, 2, 0);
    insertRouteRequest.run(route2Id, req2Id, 1, 0);

    // Платежи
    insertPayment.run(client1Id, req1Id, 15000, '2026-01-20', 'Оплата по договору № 001/2025', 'non_cash');
    insertPayment.run(client2Id, req2Id, 8500, '2026-01-22', 'Оплата по договору № 002/2025', 'cash');

    // Пара примерных уведомлений
    const adminId = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@clean.city').id;
    insertNotification.run(adminId, 'driver', 'Напоминание: завтра техосмотр всех транспортных средств');
    insertNotification.run(
      adminId,
      'dispatcher',
      'Обновлены тарифы для клиентов премиум-сегмента',
    );
  })();
}

seedUsers();
seedDemoData();

// Обновляем статусы и даты заявок, чтобы они соответствовали макету
function updateRequestStatuses() {
  try {
    // Находим заявки по адресам и обновляем их статусы и даты
    const request1 = db.prepare('SELECT id FROM requests WHERE address = ?').get('г. Москва, ул. Ленина, д. 1');
    const request2 = db.prepare('SELECT id FROM requests WHERE address = ?').get('г. Москва, пр. Мира, д. 15');
    
    if (request1) {
      db.prepare('UPDATE requests SET status = ?, planned_date = ? WHERE id = ?').run('new', '2026-01-28', request1.id);
    }
    if (request2) {
      db.prepare('UPDATE requests SET status = ?, planned_date = ? WHERE id = ?').run('in_progress', '2026-01-29', request2.id);
    }
  } catch (e) {
    // Игнорируем ошибки
  }
}

// Обновляем коды типов отходов, чтобы они соответствовали макету
function updateWasteTypeCodes() {
  try {
    // Обновляем коды для существующих типов отходов
    db.prepare("UPDATE waste_types SET code = ? WHERE name LIKE 'ТБО%'").run('73110001304');
    db.prepare("UPDATE waste_types SET code = ? WHERE name LIKE 'Строительный%'").run('89000001395');
    db.prepare("UPDATE waste_types SET code = ? WHERE name LIKE 'Садовый%'").run('97000000000');
  } catch (e) {
    // Игнорируем ошибки
  }
}

// Обновляем данные транспорта, чтобы они соответствовали макету
function updateVehiclesData() {
  try {
    // Обновляем грузоподъёмность в тоннах и госномера
    db.prepare("UPDATE vehicles SET weight_capacity_tons = ? WHERE plate_number LIKE 'A123BC%'").run(5);
    db.prepare("UPDATE vehicles SET weight_capacity_tons = ? WHERE plate_number LIKE 'K456MH%'").run(7);
    db.prepare("UPDATE vehicles SET weight_capacity_tons = ? WHERE plate_number LIKE 'P789%'").run(3);
    // Обновляем госномер для третьего транспорта
    db.prepare("UPDATE vehicles SET plate_number = ? WHERE plate_number = 'P789OP50'").run('P789ОП50');
  } catch (e) {
    // Игнорируем ошибки
  }
}

// Обновляем данные водителей, чтобы они соответствовали макету
function updateDriversData() {
  try {
    // Обновляем статусы водителей
    db.prepare("UPDATE drivers SET status = ? WHERE full_name LIKE 'Сидоров%'").run('available');
    db.prepare("UPDATE drivers SET status = ? WHERE full_name LIKE 'Михайлов%'").run('on_route');
    db.prepare("UPDATE drivers SET status = ? WHERE full_name LIKE 'Николаев%'").run('vacation');
  } catch (e) {
    // Игнорируем ошибки
  }
}

// Обновляем данные платежей, чтобы они соответствовали макету
function updatePaymentsData() {
  try {
    // Обновляем способ оплаты для существующих платежей
    db.prepare("UPDATE payments SET payment_method = ? WHERE amount = 15000").run('non_cash');
    db.prepare("UPDATE payments SET payment_method = ? WHERE amount = 8500").run('cash');
  } catch (e) {
    // Игнорируем ошибки
  }
}

updateRequestStatuses();
updateWasteTypeCodes();
updateVehiclesData();
updateDriversData();
updatePaymentsData();

export default db;

