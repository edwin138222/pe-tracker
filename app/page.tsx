'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import StockCard from '@/components/StockCard';
import AddStockModal from '@/components/AddStockModal';
import { Stock } from '@/lib/db';

const POLL_INTERVAL_MS = 30 * 60 * 1000; // 30 分鐘

function playAlertSound() {
  const ctx = new AudioContext();
  const gain = ctx.createGain();
  gain.gain.value = 0.4;
  gain.connect(ctx.destination);
  // 兩聲 beep
  [0, 0.3].forEach(startOffset => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 880;
    osc.connect(gain);
    osc.start(ctx.currentTime + startOffset);
    osc.stop(ctx.currentTime + startOffset + 0.2);
  });
}

function isTradingHours(): boolean {
  const now = new Date();
  const cst = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Taipei' }));
  const day = cst.getDay();
  if (day === 0 || day === 6) return false;
  const h = cst.getHours();
  const m = cst.getMinutes();
  const minutes = h * 60 + m;
  return minutes >= 9 * 60 && minutes <= 15 * 60;
}

export default function HomePage() {
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>('default');
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadStocks = useCallback(async () => {
    const res = await fetch('/api/stocks');
    const data = await res.json();
    setStocks(data);
  }, []);

  const runCheck = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch('/api/check');
      const data = await res.json();

      if (data.updated?.length > 0) {
        await loadStocks();
      }

      if ((data.alerts ?? []).length > 0) {
        // 瀏覽器音效
        playAlertSound();
      }

      for (const alert of data.alerts ?? []) {
        const label = alert.direction === 'below' ? '≤' : '≥';
        // 瀏覽器通知（Tab 開著時）
        if (Notification.permission === 'granted') {
          new Notification(`📊 ${alert.ticker} ${alert.name ?? ''} 本益比提醒`, {
            body: `目前本益比 ${alert.current_pe.toFixed(2)} ${label} 目標 ${alert.target_pe}`,
            icon: '/favicon.ico',
          });
        }
        // Mac 通知 + Email 已在 server 端發出（/api/check）
      }

      setLastChecked(new Date().toLocaleTimeString('zh-TW', { timeZone: 'Asia/Taipei' }));
    } finally {
      setChecking(false);
    }
  }, [loadStocks]);

  useEffect(() => {
    loadStocks();
    if ('Notification' in window) {
      setNotifPermission(Notification.permission);
    }
  }, [loadStocks]);

  // 自動 poll：只在交易時段
  useEffect(() => {
    const autoCheck = () => { if (isTradingHours()) runCheck(); };
    intervalRef.current = setInterval(autoCheck, POLL_INTERVAL_MS);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [runCheck]);

  async function requestNotifPermission() {
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  }

  async function handleDelete(id: number) {
    await fetch(`/api/stocks/${id}`, { method: 'DELETE' });
    setStocks(prev => prev.filter(s => s.id !== id));
  }

  function handleAdded(stock: Stock) {
    setStocks(prev => [stock, ...prev]);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-8">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">本益比追蹤</h1>
            <p className="text-sm text-gray-400 mt-0.5">台股 · 資料來源：證交所</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/market"
              className="text-sm text-gray-400 hover:text-gray-600 px-3 py-2"
            >
              全市場本益比
            </Link>
            <button
              onClick={() => setShowModal(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              + 新增股票
            </button>
          </div>
        </div>

        {notifPermission === 'default' && (
          <div className="mb-4 flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
            <p className="text-sm text-blue-700">允許通知，本益比達標時立刻提醒你</p>
            <button
              onClick={requestNotifPermission}
              className="text-sm font-medium text-blue-600 hover:underline ml-4"
            >
              允許通知
            </button>
          </div>
        )}
        {notifPermission === 'denied' && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
            <p className="text-sm text-red-600">通知已被封鎖，請在瀏覽器設定中允許此網站傳送通知</p>
          </div>
        )}

        {stocks.length === 0 ? (
          <div className="text-center py-20 text-gray-300">
            <p className="text-4xl mb-3">📈</p>
            <p className="text-sm">還沒有追蹤的股票</p>
            <p className="text-sm mt-1">點「+ 新增股票」開始追蹤</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {stocks.map(stock => (
              <StockCard key={stock.id} stock={stock} onDelete={handleDelete} />
            ))}
          </div>
        )}

        <div className="mt-8 flex items-center justify-between text-xs text-gray-300">
          <span>每 30 分鐘自動檢查（09:00–15:00 交易時段）</span>
          <div className="flex items-center gap-2">
            {lastChecked && <span>上次檢查：{lastChecked}</span>}
            <button
              onClick={runCheck}
              disabled={checking}
              className="text-blue-400 hover:text-blue-500 disabled:opacity-40"
            >
              {checking ? '檢查中...' : '立刻檢查'}
            </button>
          </div>
        </div>

      </div>

      {showModal && (
        <AddStockModal onClose={() => setShowModal(false)} onAdded={handleAdded} />
      )}
    </div>
  );
}
