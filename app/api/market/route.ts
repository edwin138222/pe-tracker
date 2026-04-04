import { NextRequest, NextResponse } from 'next/server';
import { getPool, initSchema } from '@/lib/db';
import { TW50_TICKERS } from '@/lib/tw50';

export async function GET(req: NextRequest) {
  await initSchema();
  const pool = getPool();
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  const tw50Only = req.nextUrl.searchParams.get('tw50') === '1';

  let rows;

  if (tw50Only) {
    // 台灣50：固定清單，直接用 IN 查詢，依本益比排序
    const tickers = Array.from(TW50_TICKERS);
    const placeholders = tickers.map((_, i) => `$${i + 1}`).join(',');
    const query = q
      ? `SELECT ticker, name, pe FROM stock_master
         WHERE ticker = ANY(ARRAY[${placeholders}])
           AND (ticker ILIKE $${tickers.length + 1} OR name LIKE $${tickers.length + 1})
         ORDER BY pe ASC NULLS LAST`
      : `SELECT ticker, name, pe FROM stock_master
         WHERE ticker = ANY(ARRAY[${placeholders}])
         ORDER BY pe ASC NULLS LAST`;
    const params = q ? [...tickers, `%${q}%`] : tickers;
    ({ rows } = await pool.query(query, params));
  } else if (q) {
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
