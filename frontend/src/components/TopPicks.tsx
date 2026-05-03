"use client";

import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5001";

type Pick = {
  rank?: number;
  ticker: string;
  name: string;
  sector?: string;
  price?: number;
  composite_score?: number;
  rsi?: number;
  signal?: string;
  grade?: "A" | "B" | "C" | string;
};

type Response = {
  timestamp?: string;
  top_picks?: Pick[];
};

function gradeStyle(grade?: string) {
  switch (grade) {
    case "A":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-400/30";
    case "B":
      return "bg-blue-500/10 text-blue-400 border-blue-400/30";
    case "C":
      return "bg-amber-500/10 text-amber-400 border-amber-400/30";
    default:
      return "bg-white/5 text-gray-300 border-white/10";
  }
}

function signalStyle(signal?: string) {
  if (!signal) return "text-gray-400";
  if (/strong\s*buy/i.test(signal)) return "text-emerald-400 font-semibold";
  if (/buy/i.test(signal)) return "text-emerald-300";
  if (/hold/i.test(signal)) return "text-amber-400";
  if (/sell/i.test(signal)) return "text-red-400";
  return "text-gray-300";
}

export default function TopPicks() {
  const [data, setData] = useState<Pick[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${API_BASE}/api/top-picks`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: Response) => {
        if (cancelled) return;
        setData(json?.top_picks ?? []);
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

  return (
    <section className="bg-[#1c1c1e] border border-white/10 rounded-2xl overflow-hidden">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Smart Money Top Picks</h2>
        <span className="text-xs text-gray-400">Composite score ranking</span>
      </div>

      {loading ? (
        <div className="p-6">
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-10 bg-white/5 rounded animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : error || !data || data.length === 0 ? (
        <div className="p-6 text-sm text-gray-400">
          {error
            ? `Could not load top picks (${error}).`
            : "No top picks yet. Run screener.py on the backend to populate."}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-400 border-b border-white/10">
                <th className="px-5 py-3">Rank</th>
                <th className="px-5 py-3">Ticker</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Sector</th>
                <th className="px-5 py-3 text-right">Score</th>
                <th className="px-5 py-3 text-right">RSI</th>
                <th className="px-5 py-3">Signal</th>
                <th className="px-5 py-3 text-center">Grade</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p, i) => (
                <tr
                  key={p.ticker}
                  className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02]"
                >
                  <td className="px-5 py-3 text-gray-400 tabular-nums">
                    #{p.rank ?? i + 1}
                  </td>
                  <td className="px-5 py-3 font-semibold text-white">
                    {p.ticker}
                  </td>
                  <td className="px-5 py-3 text-gray-300 max-w-[16rem] truncate">
                    {p.name}
                  </td>
                  <td className="px-5 py-3 text-gray-400">
                    {p.sector ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-white">
                    {p.composite_score?.toFixed(1) ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-gray-300">
                    {p.rsi?.toFixed(1) ?? "—"}
                  </td>
                  <td className={`px-5 py-3 ${signalStyle(p.signal)}`}>
                    {p.signal ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-center">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full border text-xs font-bold ${gradeStyle(
                        p.grade
                      )}`}
                    >
                      {p.grade ?? "?"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
