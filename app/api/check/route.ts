import { NextResponse } from 'next/server';
import { getPool, initSchema, Stock } from '@/lib/db';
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
  const { rows: stocks } = await pool.query(
    'SELECT * FROM stocks WHERE current_pe IS NOT NULL'
  );

  if (stocks.length === 0) {
    return NextResponse.json({ alerts: [], updated: [] });
  }

  const alerts: AlertResult[] = [];
  const updated: string[] = [];

  for (const stock of stocks as Stock[]) {
    const pe = stock.current_pe!;
    updated.push(stock.ticker);

    const triggered =
      (stock.direction === 'below' && pe <= stock.target_pe) ||
      (stock.direction === 'above' && pe >= stock.target_pe);

    if (!triggered) continue;

    // 去重：今日 CST 已觸發過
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
      name: stock.name,
      current_pe: pe,
      target_pe: stock.target_pe,
      direction: stock.direction,
    };

    sendAllNotifications(alertInfo);
    alerts.push({ stock_id: stock.id, ...alertInfo });
  }

  return NextResponse.json({ alerts, updated });
}
