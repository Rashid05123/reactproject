PRAGMA foreign_keys = ON;

-- Пользователи системы (роли: admin, dispatcher, driver)
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    phone TEXT,
    role TEXT NOT NULL CHECK(role IN ('admin', 'dispatcher', 'driver')),
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Клиенты
CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    legal_address TEXT,
    actual_address TEXT NOT NULL,
    contract_number TEXT,
    contract_date DATE,
    tariff REAL DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK(status IN ('active', 'suspended', 'terminated')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Типы отходов
CREATE TABLE IF NOT EXISTS waste_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT,
    unit TEXT DEFAULT 'м³',
    price_per_unit REAL DEFAULT 0
);

-- Транспортные средства
CREATE TABLE IF NOT EXISTS vehicles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plate_number TEXT UNIQUE NOT NULL,
    model TEXT,
    capacity REAL NOT NULL, -- м³
    status TEXT DEFAULT 'free' CHECK(status IN ('free', 'on_route', 'maintenance'))
);

-- Водители
CREATE TABLE IF NOT EXISTS drivers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone TEXT,
    license_number TEXT,
    current_vehicle_id INTEGER,
    FOREIGN KEY (current_vehicle_id) REFERENCES vehicles(id)
);

-- Заявки на вывоз
CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    address TEXT NOT NULL,
    waste_type_id INTEGER NOT NULL,
    volume REAL NOT NULL,
    requested_date DATE NOT NULL,
    planned_date DATE,
    status TEXT DEFAULT 'new' CHECK(status IN ('new', 'planned', 'in_progress', 'completed', 'cancelled')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
    FOREIGN KEY (waste_type_id) REFERENCES waste_types(id)
);

-- Маршруты
CREATE TABLE IF NOT EXISTS routes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    route_date DATE NOT NULL,
    vehicle_id INTEGER NOT NULL,
    driver_id INTEGER NOT NULL,
    status TEXT DEFAULT 'planned' CHECK(status IN ('planned', 'in_progress', 'completed')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
    FOREIGN KEY (driver_id) REFERENCES drivers(id)
);

-- Связь маршрутов и заявок (многие-ко-многим)
CREATE TABLE IF NOT EXISTS route_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    route_id INTEGER NOT NULL,
    request_id INTEGER NOT NULL,
    execution_order INTEGER NOT NULL,
    completed BOOLEAN DEFAULT 0,
    issue_description TEXT,
    completed_at DATETIME,
    FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
    FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
    UNIQUE(route_id, request_id)
);

-- Платежи
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL,
    request_id INTEGER, -- может быть null, если общий платёж
    amount REAL NOT NULL,
    payment_date DATE NOT NULL,
    description TEXT,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
    FOREIGN KEY (request_id) REFERENCES requests(id)
);

-- Уведомления (внутрисистемные)
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_user_id INTEGER,
    to_user_id INTEGER, -- null если группе
    to_role TEXT CHECK(to_role IN ('admin', 'dispatcher', 'driver')),
    message TEXT NOT NULL,
    sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT 0,
    FOREIGN KEY (from_user_id) REFERENCES users(id),
    FOREIGN KEY (to_user_id) REFERENCES users(id)
);

-- Начальные пользователи создаются программно в src/db.js, здесь seed не нужен.


