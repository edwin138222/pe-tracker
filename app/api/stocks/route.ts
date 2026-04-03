import { NextRequest, NextResponse } from 'next/server';
import { getPool, initSchema } from '@/lib/db';
import { fetchTwsePeData } from '@/lib/twse';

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

  let name: string | null = null;
  let current_pe: number | null = null;
  try {
    const twseData = await fetchTwsePeData();
    const stock = twseData.get(ticker.trim());
    if (!stock) {
      return NextResponse.json({ error: `找不到股票代號 ${ticker}，請確認代號正確` }, { status: 400 });
    }
    name = stock.Name;
    const pe = parseFloat(stock.PEratio);
    current_pe = isNaN(pe) ? null : pe;
  } catch {
    // TWSE 失敗時仍允許新增
  }

  const { rows } = await pool.query(
    `INSERT INTO stocks (ticker, name, target_pe, direction, current_pe, last_fetched_at)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [ticker.trim(), name, Number(target_pe), direction, current_pe, current_pe ? new Date() : null]
  );

  return NextResponse.json(rows[0], { status: 201 });
}
