import { NextRequest, NextResponse } from 'next/server';
import { searchStocks } from '@/lib/twse';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (!q) return NextResponse.json([]);

  try {
    const results = await searchStocks(q);
    return NextResponse.json(results.map(r => ({
      ticker: r.ticker,
      name: r.name,
      pe: r.pe !== null ? r.pe.toFixed(2) : '',
    })));
  } catch (err) {
    console.error('[search error]', err);
    return NextResponse.json({ error: '搜尋失敗，請稍後再試' }, { status: 503 });
  }
}
