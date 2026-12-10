-- Execute as root; reuses the existing trading_user and password.
CREATE DATABASE IF NOT EXISTS trading_orm_db CHARACTER SET utf8mb4;
GRANT ALL PRIVILEGES ON trading_orm_db.* TO 'trading_user'@'localhost';
