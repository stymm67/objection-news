// frontend/src/components/MarketTicker.jsx
import React, { useEffect, useState } from 'react';
import api from '../api/client';

export default function MarketTicker() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await api.get('/ticker');
        if (active && res.data?.data) setData(res.data.data);
      } catch {
        // silent fallback
      }
    };
    load();
    const id = setInterval(load, 120000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  if (!data) return null;

  const fmt = (n) => new Intl.NumberFormat('en-IN').format(n);

  const items = [
    ...data.weather.map((w) => ({
      tag: 'WEATHER',
      label: w.city,
      value: `${w.temp}°C`,
      change: null,
    })),
    {
      tag: 'BULLION',
      label: 'Gold 24K (10g)',
      value: `₹${fmt(data.commodities.gold24k)}`,
      change: null,
    },
    {
      tag: 'BULLION',
      label: 'Gold 22K (10g)',
      value: `₹${fmt(data.commodities.gold22k)}`,
      change: null,
    },
    {
      tag: 'BULLION',
      label: 'Silver (1kg)',
      value: `₹${fmt(data.commodities.silver1kg)}`,
      change: null,
    },
    ...data.crypto.map((c) => ({
      tag: 'CRYPTO',
      label: c.symbol,
      value: `₹${fmt(c.price)}`,
      change: c.change,
    })),
  ];

  const renderTrack = (keyPrefix) =>
    items.map((item, idx) => (
      <div
        key={`${keyPrefix}-${idx}`}
        className="flex shrink-0 items-center gap-2 border-r border-stone-200 px-4 text-xs"
      >
        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
          {item.label}
        </span>
        <span className="font-semibold text-stone-900">{item.value}</span>
        {item.change !== null && (
          <span
            className={`font-semibold ${
              item.change >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {item.change >= 0 ? `▲ ${item.change}%` : `▼ ${Math.abs(item.change)}%`}
          </span>
        )}
      </div>
    ));

  return (
    <div className="border-b border-stone-200 bg-stone-50">
      <style>{`
        @keyframes ticker-marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .ticker-track {
          display: flex;
          width: max-content;
          animation: ticker-marquee 32s linear infinite;
        }
        .ticker-wrapper:hover .ticker-track {
          animation-play-state: paused;
        }
      `}</style>

      <div className="mx-auto flex max-w-7xl items-center overflow-hidden">
        {/* Fixed Left LIVE Badge */}
        <div className="z-10 flex shrink-0 items-center gap-1.5 border-r border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-red-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />
          Live Desk
        </div>

        {/* Smooth Single-Line Scrolling Track */}
        <div className="ticker-wrapper relative flex-1 overflow-hidden py-1.5">
          <div className="ticker-track">
            {renderTrack('a')}
            {renderTrack('b')}
          </div>
        </div>
      </div>
    </div>
  );
}