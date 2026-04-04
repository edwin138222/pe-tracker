import { NextRequest, NextResponse } from 'next/server';
import { getPool, initSchema } from '@/lib/db';

export async function GET(req: NextRequest) {
  await initSchema();
  const pool = getPool();
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';

  let rows;
  if (q) {
    const pattern = `%${q}%`;
    ({ rows } = await pool.query(
      `SELECT ticker, name, pe FROM stock_master
       WHERE ticker ILIKE $1 OR name LIKE $1
       ORDER BY pe ASC NULLS LAST
       LIMIT 100`,
      [pattern]
    ));
  } else {
    ({ rows } = await pool.query(
      `SELECT ticker, name, pe FROM stock_master
       ORDER BY pe ASC NULLS LAST
       LIMIT 200`
    ));
  }

  return NextResponse.json(rows);
}
