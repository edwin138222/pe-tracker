export interface TwseStock {
  Code: string;
  Name: string;
  PEratio: string;
  DividendYield: string;
  PBratio: string;
}

let cache: { data: Map<string, TwseStock>; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 分鐘快取，避免重複打 API

export async function fetchTwsePeData(): Promise<Map<string, TwseStock>> {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.data;
  }

  const res = await fetch(
    'https://openapi.twse.com.tw/v1/exchangeReport/BWIBBU_d',
    { next: { revalidate: 900 } }
  );

  if (!res.ok) {
    throw new Error(`TWSE API 回應錯誤: ${res.status}`);
  }

  const raw: TwseStock[] = await res.json();
  const map = new Map<string, TwseStock>();
  for (const item of raw) {
    map.set(item.Code, item);
  }

  cache = { data: map, fetchedAt: now };
  return map;
}
