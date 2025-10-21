CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users_read (
  id UUID PRIMARY KEY,
  email TEXT,
  name TEXT,
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  deleted BOOLEAN DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_users_read_email ON users_read(email);
CREATE INDEX IF NOT EXISTS idx_users_read_created ON users_read(created_at);
