import { NextResponse } from 'next/server';
import { getPool, initSchema, Stock } from '@/lib/db';
import { fetchTwsePeData } from '@/lib/twse';
import { sendAllNotifications } from '@/lib/notifier';

export interface AlertResult {
  stock_id: number;
  ticker: string;
  name: string | null;
  current_pe: number;
  target_pe: number;
  direction: 'below' | 'above';
}

export async function GET() {
  await initSchema();
  const pool = getPool();
  const { rows: stocks } = await pool.query('SELECT * FROM stocks');

  if (stocks.length === 0) {
    return NextResponse.json({ alerts: [], updated: [] });
  }

  let twseData;
  try {
    twseData = await fetchTwsePeData();
  } catch {
    return NextResponse.json({ error: 'TWSE API 無法連線', alerts: [], updated: [] }, { status: 503 });
  }

  const alerts: AlertResult[] = [];
  const updated: string[] = [];

  for (const stock of stocks as Stock[]) {
    const twse = twseData.get(stock.ticker);
    if (!twse) continue;

    const pe = parseFloat(twse.PEratio);
    if (isNaN(pe)) continue;

    await pool.query(
      'UPDATE stocks SET current_pe = $1, last_fetched_at = NOW(), name = $2 WHERE id = $3',
      [pe, twse.Name, stock.id]
    );
    updated.push(stock.ticker);

    const triggered =
      (stock.direction === 'below' && pe <= stock.target_pe) ||
      (stock.direction === 'above' && pe >= stock.target_pe);

    if (!triggered) continue;

    // 去重：同一股票今日 CST 已觸發過
    const { rows: existing } = await pool.query(
      `SELECT id FROM alert_log
       WHERE stock_id = $1
         AND DATE(triggered_at AT TIME ZONE 'Asia/Taipei') = DATE(NOW() AT TIME ZONE 'Asia/Taipei')`,
      [stock.id]
    );
    if (existing.length > 0) continue;

    try {
      await pool.query(
        'INSERT INTO alert_log (stock_id, triggered_pe) VALUES ($1, $2)',
        [stock.id, pe]
      );
    } catch {
      continue;
    }

    const alertInfo = {
      ticker: stock.ticker,
      name: twse.Name,
      current_pe: pe,
      target_pe: stock.target_pe,
      direction: stock.direction,
    };

    sendAllNotifications(alertInfo);
    alerts.push({ stock_id: stock.id, ...alertInfo });
  }

  return NextResponse.json({ alerts, updated });
}
