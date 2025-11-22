-- create_tables.sql
CREATE DATABASE IF NOT EXISTS taskapp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE taskapp;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) DEFAULT 'Local User',
  email VARCHAR(255) DEFAULT ''
);

CREATE TABLE IF NOT EXISTS tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status ENUM('todo','inprogress','done') DEFAULT 'todo',
  priority ENUM('low','medium','high') DEFAULT 'medium',
  due_date DATE NULL,
  tags VARCHAR(255) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- optional seed
INSERT INTO users (name,email) VALUES ('Local User','local@example.com');
INSERT INTO tasks (title,description,status,priority,due_date,tags) VALUES
('Design homepage','Make hero and features section','todo','high',NULL,'design,ui'),
('Backend API','Create REST endpoints for tasks','inprogress','high',NULL,'backend,php'),
('Write README','Document setup steps','done','low',NULL,'docs');