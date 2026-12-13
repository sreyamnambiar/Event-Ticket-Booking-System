import { Pool } from 'pg';

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at    TIMESTAMPTZ NOT NULL
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

  CREATE TABLE IF NOT EXISTS events (
    id               SERIAL PRIMARY KEY,
    code             TEXT NOT NULL,
    name             TEXT NOT NULL,
    venue            TEXT NOT NULL,
    category         TEXT NOT NULL,
    date_time        TIMESTAMPTZ NOT NULL,
    price_cents      INTEGER NOT NULL CHECK (price_cents >= 0),
    seats_available  INTEGER NOT NULL CHECK (seats_available >= 0)
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_events_code_lower ON events (LOWER(code));

  CREATE TABLE IF NOT EXISTS bookings (
    id                SERIAL PRIMARY KEY,
    user_id           INTEGER NOT NULL REFERENCES users(id),
    event_id          INTEGER NOT NULL REFERENCES events(id),
    tickets           INTEGER NOT NULL CHECK (tickets >= 1),
    total_price_cents INTEGER NOT NULL,
    booked_at         TIMESTAMPTZ NOT NULL,
    status            TEXT NOT NULL CHECK (status IN ('confirmed', 'cancelled'))
  );

  CREATE INDEX IF NOT EXISTS idx_events_date_time ON events(date_time);
  CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
  CREATE INDEX IF NOT EXISTS idx_bookings_event ON bookings(event_id);
`;

export async function initializeDatabase(db: Pool): Promise<void> {
  await db.query(SCHEMA);
}

export async function openDatabase(connectionString: string): Promise<Pool> {
  const db = new Pool({ connectionString, max: 5 });
  try {
    await initializeDatabase(db);
    return db;
  } catch (error) {
    await db.end();
    throw error;
  }
}
