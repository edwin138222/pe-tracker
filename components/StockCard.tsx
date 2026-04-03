'use client';

import { Stock } from '@/lib/db';

interface Props {
  stock: Stock;
  onDelete: (id: number) => void;
}

export default function StockCard({ stock, onDelete }: Props) {
  const { id, ticker, name, target_pe, direction, current_pe, last_fetched_at } = stock;

  // 計算進度條
  let progress = 0;
  let triggered = false;
  if (current_pe !== null) {
    if (direction === 'below') {
      progress = Math.min((current_pe / target_pe) * 100, 100);
      triggered = current_pe <= target_pe;
    } else {
      progress = Math.min((target_pe / current_pe) * 100, 100);
      triggered = current_pe >= target_pe;
    }
  }

  const directionLabel = direction === 'below' ? '跌至' : '漲至';
  const fetchedTime = last_fetched_at ? last_fetched_at.slice(0, 16).replace('T', ' ') : null;

  return (
    <div className={`rounded-xl border p-5 bg-white shadow-sm flex flex-col gap-3 ${triggered ? 'border-red-400' : 'border-gray-200'}`}>
      {/* 標題列 */}
      <div className="flex items-start justify-between">
        <div>
          <span className="text-lg font-bold text-gray-900">{ticker}</span>
          {name && <span className="ml-2 text-sm text-gray-500">{name}</span>}
        </div>
        <button
          onClick={() => onDelete(id)}
          className="text-gray-300 hover:text-red-400 text-lg leading-none transition-colors"
          title="刪除"
        >
          ✕
        </button>
      </div>

      {/* 本益比數值 */}
      <div className="flex items-end gap-2">
        <span className="text-3xl font-semibold text-gray-900">
          {current_pe !== null ? current_pe.toFixed(2) : '—'}
        </span>
        <span className="text-sm text-gray-400 mb-1">目前本益比</span>
      </div>

      {/* 進度條 */}
      <div>
        <div className="flex justify-between text-xs text-gray-400 mb-1">
          <span>目標：{directionLabel} {target_pe}</span>
          {current_pe !== null && (
            <span className={triggered ? 'text-red-500 font-medium' : ''}>
              {triggered ? '已達標 🔔' : `${progress.toFixed(0)}%`}
            </span>
          )}
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-500 ${triggered ? 'bg-red-400' : 'bg-blue-400'}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* 更新時間 */}
      {fetchedTime && (
        <p className="text-xs text-gray-300">更新：{fetchedTime}（每交易日收盤後）</p>
      )}
    </div>
  );
}
