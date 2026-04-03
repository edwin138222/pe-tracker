'use client';

import { useState, useEffect, useRef } from 'react';
import { Stock } from '@/lib/db';

interface SearchResult {
  ticker: string;
  name: string;
  pe: string;
}

interface Props {
  onClose: () => void;
  onAdded: (stock: Stock) => void;
}

export default function AddStockModal({ onClose, onAdded }: Props) {
  const [query, setQuery] = useState('');           // 搜尋框輸入（代號或中文名稱）
  const [selectedTicker, setSelectedTicker] = useState('');
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [targetPe, setTargetPe] = useState('');
  const [direction, setDirection] = useState<'below' | 'above'>('below');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 搜尋 debounce
  useEffect(() => {
    if (!query || selectedTicker) {
      setSuggestions([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/stocks/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setSuggestions(Array.isArray(data) ? data : []);
        setShowSuggestions(true);
      } finally {
        setSearching(false);
      }
    }, 300);
  }, [query, selectedTicker]);

  function handleSelect(result: SearchResult) {
    setSelectedTicker(result.ticker);
    setQuery(`${result.ticker} ${result.name}`);
    setSuggestions([]);
    setShowSuggestions(false);
  }

  function handleQueryChange(val: string) {
    setQuery(val);
    setSelectedTicker('');   // 清空已選，讓搜尋重新觸發
  }

  async function handleSubmit(e: { preventDefault: () => void }) {
    e.preventDefault();
    setError('');

    const ticker = selectedTicker || query.trim();
    if (!ticker) {
      setError('請輸入股票代號或名稱並從清單中選擇');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/stocks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticker, target_pe: Number(targetPe), direction }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '新增失敗');
        return;
      }
      onAdded(data);
      onClose();
    } catch {
      setError('網路錯誤，請稍後再試');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold text-gray-900 mb-4">新增追蹤股票</h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">

          {/* 搜尋框 */}
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              股票代號 / 公司名稱
            </label>
            <input
              type="text"
              value={query}
              onChange={e => handleQueryChange(e.target.value)}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="例：2330 或 台積電"
              autoComplete="off"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
            {searching && (
              <span className="absolute right-3 top-8 text-xs text-gray-400">搜尋中...</span>
            )}

            {/* 下拉建議清單 */}
            {showSuggestions && suggestions.length > 0 && (
              <ul className="absolute z-10 w-full bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-48 overflow-y-auto">
                {suggestions.map(s => (
                  <li
                    key={s.ticker}
                    onMouseDown={() => handleSelect(s)}
                    className="px-3 py-2 hover:bg-blue-50 cursor-pointer flex items-center justify-between"
                  >
                    <span className="text-sm">
                      <span className="font-medium text-gray-900">{s.ticker}</span>
                      <span className="ml-2 text-gray-500">{s.name}</span>
                    </span>
                    {s.pe && <span className="text-xs text-gray-400">PE {s.pe}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 目標本益比 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">目標本益比</label>
            <input
              type="number"
              value={targetPe}
              onChange={e => setTargetPe(e.target.value)}
              placeholder="例：15"
              min="0.1"
              step="0.1"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              required
            />
          </div>

          {/* 提醒條件 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">提醒條件</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDirection('below')}
                className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${direction === 'below' ? 'bg-blue-50 border-blue-400 text-blue-700 font-medium' : 'border-gray-200 text-gray-500'}`}
              >
                本益比 ≤ 目標（買入）
              </button>
              <button
                type="button"
                onClick={() => setDirection('above')}
                className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${direction === 'above' ? 'bg-orange-50 border-orange-400 text-orange-700 font-medium' : 'border-gray-200 text-gray-500'}`}
              >
                本益比 ≥ 目標（賣出）
              </button>
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <div className="flex gap-2 mt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 rounded-lg border border-gray-200 text-sm text-gray-500 hover:bg-gray-50">
              取消
            </button>
            <button type="submit" disabled={loading} className="flex-1 py-2 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-50">
              {loading ? '驗證中...' : '新增'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
