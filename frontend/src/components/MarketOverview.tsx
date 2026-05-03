"use client";

import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5001";

type Quote = {
  name: string;
  price: number;
  change: number;
};

type MarketData = {
  timestamp?: string;
  indices?: Record<string, Quote>;
  volatility?: Record<string, Quote>;
  bonds?: Record<string, Quote>;
  currencies?: Record<string, Quote>;
  commodities?: Record<string, Quote>;
};

type FlatQuote = Quote & { symbol: string; category: string };

const CATEGORY_ORDER: Array<keyof MarketData> = [
  "indices",
  "volatility",
  "bonds",
  "currencies",
  "commodities",
];

function flatten(data: MarketData): FlatQuote[] {
  const out: FlatQuote[] = [];
  for (const cat of CATEGORY_ORDER) {
    const group = data[cat] as Record<string, Quote> | undefined;
    if (!group) continue;
    for (const [symbol, q] of Object.entries(group)) {
      if (!q) continue;
      out.push({ ...q, symbol, category: String(cat) });
    }
  }
  return out;
}

function ChangeArrow({ change }: { change: number }) {
  const positive = change >= 0;
  return (
    <span
      className={`inline-flex items-center gap-1 text-sm font-medium ${
        positive ? "text-emerald-400" : "text-red-400"
      }`}
    >
      <svg
        width="10"
        height="10"
        viewBox="0 0 10 10"
        className={positive ? "" : "rotate-180"}
        aria-hidden
      >
        <path d="M5 1 L9 9 L1 9 Z" fill="currentColor" />
      </svg>
      {positive ? "+" : ""}
      {change.toFixed(2)}%
    </span>
  );
}

function CardSkeleton() {
  return (
    <div className="bg-[#1c1c1e] border border-white/10 rounded-2xl p-4 animate-pulse">
      <div className="h-3 w-16 bg-white/10 rounded mb-3" />
      <div className="h-6 w-24 bg-white/10 rounded mb-2" />
      <div className="h-3 w-12 bg-white/10 rounded" />
    </div>
  );
}

export default function MarketOverview() {
  const [data, setData] = useState<MarketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${API_BASE}/api/market-data`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <section>
        <h2 className="text-lg font-semibold mb-3">Market Overview</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </section>
    );
  }

  const quotes = data ? flatten(data) : [];

  if (error || quotes.length === 0) {
    return (
      <section>
        <h2 className="text-lg font-semibold mb-3">Market Overview</h2>
        <div className="bg-[#1c1c1e] border border-white/10 rounded-2xl p-6 text-gray-400 text-sm">
          {error
            ? `Could not reach the market data API (${error}). Make sure the backend is running on :5001.`
            : "No market data yet. Run the backend market_data.py script to populate."}
        </div>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-lg font-semibold mb-3">Market Overview</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {quotes.map((q) => (
          <div
            key={`${q.category}-${q.symbol}`}
            className="bg-[#1c1c1e] border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-400 uppercase tracking-wide">
                {q.symbol}
              </span>
              <span className="text-[10px] text-gray-500">{q.category}</span>
            </div>
            <div className="text-white text-xl font-semibold tabular-nums">
              {q.price.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
            </div>
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-gray-400 truncate">{q.name}</span>
              <ChangeArrow change={q.change} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
