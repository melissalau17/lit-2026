-- Run as a MySQL administrator on a fresh MySQL 8.0.16+ database.
-- Replace the example password before running. Use the same password in Java's environment.
CREATE DATABASE IF NOT EXISTS trading_db CHARACTER SET utf8mb4;
CREATE USER IF NOT EXISTS 'trading_user'@'localhost' IDENTIFIED BY 'password';
GRANT CREATE, REFERENCES, SELECT, INSERT, UPDATE, DELETE, INDEX
ON trading_db.* TO 'trading_user'@'localhost';
