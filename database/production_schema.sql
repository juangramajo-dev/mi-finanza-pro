-- 1. Crear la base de datos (si no existe)
CREATE DATABASE IF NOT EXISTS finance_db;
USE finance_db;

-- 2. Tabla de Usuarios
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    firebase_uid VARCHAR(128) UNIQUE NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255),
    name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabla de Categorías
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT, -- NULL para categorías del sistema
    name VARCHAR(50) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Tabla de Presupuestos
CREATE TABLE IF NOT EXISTS budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    month VARCHAR(7) NOT NULL, -- Formato: 'YYYY-MM'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
    UNIQUE KEY unique_budget (user_id, category_id, month)
);

-- 5. Tabla de Transacciones
CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    type ENUM('income', 'expense') NOT NULL,
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. Insertar Categorías por Defecto (si está vacía)
INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Alimentación', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Alimentación') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Transporte', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Transporte') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Vivienda', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Vivienda') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Servicios', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Servicios') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Entretenimiento', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Entretenimiento') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Salud', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Salud') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Educación', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Educación') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Salario', 'income') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Salario') LIMIT 1;

INSERT INTO categories (name, type)
SELECT * FROM (SELECT 'Otros', 'expense') AS tmp
WHERE NOT EXISTS (SELECT name FROM categories WHERE name = 'Otros') LIMIT 1;
