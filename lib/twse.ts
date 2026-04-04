// Yahoo Finance API — 全球可用，台股代號加 .TW 後綴

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
  'Accept': 'application/json',
};

export interface StockQuote {
  ticker: string;     // 不含 .TW
  name: string;
  pe: number | null;  // trailingPE
  price: number | null;
}

// 搜尋股票（支援代號或中文名稱）
export async function searchStocks(query: string): Promise<StockQuote[]> {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&lang=zh-TW&region=TW&quotesCount=10&newsCount=0&enableFuzzyQuery=true`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Yahoo search failed: ${res.status}`);
  const data = await res.json();

  const quotes = (data.quotes ?? []).filter(
    (q: { quoteType?: string; symbol?: string }) =>
      q.quoteType === 'EQUITY' && q.symbol?.endsWith('.TW')
  );

  if (quotes.length === 0) return [];

  // 抓本益比
  const symbols = quotes.map((q: { symbol: string }) => q.symbol).join(',');
  const details = await fetchQuotes(symbols);

  return quotes.map((q: { symbol: string; longname?: string; shortname?: string }) => {
    const ticker = q.symbol.replace('.TW', '');
    return {
      ticker,
      name: q.longname || q.shortname || ticker,
      pe: details.get(q.symbol)?.pe ?? null,
      price: details.get(q.symbol)?.price ?? null,
    };
  });
}

// 批次抓多檔股票的本益比
export async function fetchPeForTickers(tickers: string[]): Promise<Map<string, StockQuote>> {
  const symbols = tickers.map(t => `${t}.TW`).join(',');
  const details = await fetchQuotes(symbols);
  const result = new Map<string, StockQuote>();
  for (const [symbol, d] of details) {
    const ticker = symbol.replace('.TW', '');
    result.set(ticker, { ticker, name: d.name, pe: d.pe, price: d.price });
  }
  return result;
}

// 內部：抓 Yahoo Finance quote
async function fetchQuotes(symbols: string): Promise<Map<string, { name: string; pe: number | null; price: number | null }>> {
  const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${symbols}&fields=trailingPE,shortName,longName,regularMarketPrice`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`Yahoo quote failed: ${res.status}`);
  const data = await res.json();

  const map = new Map<string, { name: string; pe: number | null; price: number | null }>();
  for (const q of data.quoteResponse?.result ?? []) {
    map.set(q.symbol, {
      name: q.longName || q.shortName || q.symbol,
      pe: q.trailingPE ?? null,
      price: q.regularMarketPrice ?? null,
    });
  }
  return map;
}
