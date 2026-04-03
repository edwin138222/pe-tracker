import { NextRequest, NextResponse } from 'next/server';
import { fetchTwsePeData } from '@/lib/twse';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (!q) return NextResponse.json([]);

  let twseData;
  try {
    twseData = await fetchTwsePeData();
  } catch {
    return NextResponse.json({ error: 'TWSE API 無法連線' }, { status: 503 });
  }

  const results: { ticker: string; name: string; pe: string }[] = [];
  for (const [code, stock] of twseData) {
    if (
      code.includes(q) ||
      stock.Name.includes(q)
    ) {
      results.push({ ticker: code, name: stock.Name, pe: stock.PEratio });
      if (results.length >= 10) break;
    }
  }

  return NextResponse.json(results);
}
