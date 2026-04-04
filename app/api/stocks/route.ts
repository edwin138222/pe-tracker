import { NextRequest, NextResponse } from 'next/server';
import { getPool, initSchema } from '@/lib/db';

export async function GET() {
  await initSchema();
  const pool = getPool();
  const { rows } = await pool.query('SELECT * FROM stocks ORDER BY created_at DESC');
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  await initSchema();
  const pool = getPool();
  const body = await req.json();
  const { ticker, target_pe, direction = 'below' } = body;

  if (!ticker || !target_pe) {
    return NextResponse.json({ error: '請提供股票代號和目標本益比' }, { status: 400 });
  }
  if (!['below', 'above'].includes(direction)) {
    return NextResponse.json({ error: 'direction 必須是 below 或 above' }, { status: 400 });
  }

  // 從 stock_master 查股票資料
  const { rows: master } = await pool.query(
    'SELECT name, pe FROM stock_master WHERE ticker = $1',
    [ticker.trim()]
  );

  if (master.length === 0) {
    return NextResponse.json({ error: `找不到股票代號 ${ticker}，請確認代號正確` }, { status: 400 });
  }

  const name: string = master[0].name;
  const current_pe: number | null = master[0].pe ?? null;

  const { rows } = await pool.query(
    `INSERT INTO stocks (ticker, name, target_pe, direction, current_pe, last_fetched_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [ticker.trim(), name, Number(target_pe), direction, current_pe, current_pe ? new Date() : null]
  );

  return NextResponse.json(rows[0], { status: 201 });
}
