'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

interface MarketStock {
  ticker: string;
  name: string;
  pe: number | null;
}

export default function MarketPage() {
  const [stocks, setStocks] = useState<MarketStock[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/market${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      const data = await res.json();
      setStocks(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load('');
  }, [load]);

  useEffect(() => {
    const timer = setTimeout(() => load(query), 300);
    return () => clearTimeout(timer);
  }, [query, load]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">

        <div className="flex items-center gap-3 mb-6">
          <Link href="/" className="text-gray-400 hover:text-gray-600 text-sm">← 回追蹤清單</Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">全市場本益比</h1>
            <p className="text-sm text-gray-400 mt-0.5">資料來源：證交所，每日更新</p>
          </div>
        </div>

        <input
          type="text"
          placeholder="搜尋代號或公司名稱..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-300"
        />

        {loading ? (
          <div className="text-center py-20 text-gray-300 text-sm">載入中...</div>
        ) : stocks.length === 0 ? (
          <div className="text-center py-20 text-gray-300 text-sm">找不到結果</div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50">
            <div className="grid grid-cols-3 px-4 py-2 text-xs text-gray-400 font-medium">
              <span>代號</span>
              <span>公司名稱</span>
              <span className="text-right">本益比</span>
            </div>
            {stocks.map(s => (
              <div key={s.ticker} className="grid grid-cols-3 px-4 py-3 text-sm items-center hover:bg-gray-50">
                <span className="font-mono font-semibold text-gray-800">{s.ticker}</span>
                <span className="text-gray-600 truncate pr-2">{s.name}</span>
                <span className="text-right font-medium text-gray-900">
                  {s.pe != null ? s.pe.toFixed(2) : <span className="text-gray-300">—</span>}
                </span>
              </div>
            ))}
            {!query && (
              <div className="px-4 py-3 text-xs text-gray-300 text-center">
                顯示本益比最低的 200 檔，搜尋可查任意股票
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
