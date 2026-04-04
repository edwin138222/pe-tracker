import { NextRequest, NextResponse } from 'next/server';
import { getPool, initSchema } from '@/lib/db';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (!q) return NextResponse.json([]);

  try {
    await initSchema();
    const pool = getPool();
    const pattern = `%${q}%`;
    const { rows } = await pool.query(
      `SELECT ticker, name, pe FROM stock_master
       WHERE ticker ILIKE $1 OR name LIKE $1
       ORDER BY ticker
       LIMIT 10`,
      [pattern]
    );
    return NextResponse.json(rows.map((r: { ticker: string; name: string; pe: number | null }) => ({
      ticker: r.ticker,
      name: r.name,
      pe: r.pe !== null ? Number(r.pe).toFixed(2) : '',
    })));
  } catch (err) {
    console.error('[search error]', err);
    return NextResponse.json({ error: '搜尋失敗，請稍後再試' }, { status: 503 });
  }
}
