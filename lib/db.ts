import { Pool } from 'pg';

// 單一 Pool 實例（Next.js hot-reload 安全）
declare global {
  // eslint-disable-next-line no-var
  var _pgPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!global._pgPool) {
    global._pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    });
  }
  return global._pgPool;
}

export async function initSchema() {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS stocks (
      id              SERIAL PRIMARY KEY,
      ticker          TEXT NOT NULL,
      name            TEXT,
      target_pe       REAL NOT NULL,
      direction       TEXT NOT NULL DEFAULT 'below'
                      CHECK (direction IN ('below', 'above')),
      current_pe      REAL,
      last_fetched_at TIMESTAMPTZ,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS alert_log (
      id           SERIAL PRIMARY KEY,
      stock_id     INTEGER NOT NULL REFERENCES stocks(id) ON DELETE CASCADE,
      triggered_pe REAL NOT NULL,
      triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_alert_log_dedup
      ON alert_log (stock_id, DATE(triggered_at AT TIME ZONE 'Asia/Taipei'));
  `);
}

export interface Stock {
  id: number;
  ticker: string;
  name: string | null;
  target_pe: number;
  direction: 'below' | 'above';
  current_pe: number | null;
  last_fetched_at: string | null;
  created_at: string;
}
