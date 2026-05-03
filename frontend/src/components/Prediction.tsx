"use client";

import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5001";

type Prediction = {
  bullish_probability: number;
  direction: "Bullish" | "Bearish" | "Neutral" | string;
};

type Response = {
  timestamp?: string;
  spy?: Prediction;
};

function directionStyle(direction?: string) {
  if (!direction) return "text-gray-400";
  if (/bullish/i.test(direction)) return "text-emerald-400";
  if (/bearish/i.test(direction)) return "text-red-400";
  return "text-amber-400";
}

function strokeColor(direction?: string) {
  if (!direction) return "#9ca3af";
  if (/bullish/i.test(direction)) return "#34d399";
  if (/bearish/i.test(direction)) return "#f87171";
  return "#fbbf24";
}

export default function Prediction() {
  const [data, setData] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${API_BASE}/api/prediction`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: Response) => {
        if (cancelled) return;
        setData(json?.spy ?? null);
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
    <div className="bg-[#1c1c1e] border border-white/10 rounded-2xl p-5 flex flex-col">
      <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
        SPY 5-Day Prediction
      </h3>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-10">
          <div className="h-32 w-32 rounded-full bg-white/5 animate-pulse" />
        </div>
      ) : error || !data ? (
        <div className="flex-1 flex items-center justify-center py-10 text-sm text-gray-400 text-center">
          {error
            ? "Could not load prediction."
            : "No prediction yet. Run predictor.py on the backend."}
        </div>
      ) : (
        <CircleProgress data={data} />
      )}
    </div>
  );
}

function CircleProgress({ data }: { data: Prediction }) {
  const pct = Math.max(0, Math.min(100, data.bullish_probability));
  const r = 56;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);
  const color = strokeColor(data.direction);

  return (
    <div className="flex flex-col items-center justify-center flex-1 py-4">
      <div className="relative">
        <svg width="160" height="160" viewBox="0 0 160 160">
          <circle
            cx="80"
            cy="80"
            r={r}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="12"
            fill="none"
          />
          <circle
            cx="80"
            cy="80"
            r={r}
            stroke={color}
            strokeWidth="12"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            transform="rotate(-90 80 80)"
            style={{
              transition:
                "stroke-dashoffset 700ms cubic-bezier(0.4, 0, 0.2, 1)",
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-3xl font-bold tabular-nums">
            {pct.toFixed(1)}%
          </div>
          <div className="text-[10px] text-gray-400 uppercase tracking-wider">
            Bullish prob.
          </div>
        </div>
      </div>
      <div
        className={`mt-3 text-base font-semibold ${directionStyle(
          data.direction
        )}`}
      >
        {data.direction}
      </div>
    </div>
  );
}
