"use client";

import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5001";

type FearGreed = {
  score: number;
  level: string;
  vix?: number;
};

function levelColor(score: number) {
  if (score >= 75) return "text-emerald-400";
  if (score >= 55) return "text-emerald-300";
  if (score >= 45) return "text-amber-400";
  if (score >= 25) return "text-orange-400";
  return "text-red-400";
}

export default function FearGreedGauge() {
  const [data, setData] = useState<FearGreed | null>(null);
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
        setData(json?.fear_greed ?? null);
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
        Fear &amp; Greed
      </h3>

      {loading ? (
        <div className="flex-1 flex items-center justify-center py-10">
          <div className="h-32 w-64 bg-white/5 rounded animate-pulse" />
        </div>
      ) : error || !data ? (
        <div className="flex-1 flex items-center justify-center py-10 text-sm text-gray-400 text-center">
          {error
            ? "Could not load Fear & Greed data."
            : "No Fear & Greed data yet."}
        </div>
      ) : (
        <Gauge data={data} />
      )}
    </div>
  );
}

function Gauge({ data }: { data: FearGreed }) {
  const score = Math.max(0, Math.min(100, data.score));
  // Needle: 0 -> -90deg, 100 -> 90deg
  const angle = -90 + (score / 100) * 180;

  // Semicircle arc geometry
  const cx = 100;
  const cy = 100;
  const r = 80;

  // Build colored arc segments (red -> orange -> amber -> emerald)
  const segments = [
    { start: 180, end: 144, color: "#f87171" }, // red 0-20
    { start: 144, end: 108, color: "#fb923c" }, // orange 20-40
    { start: 108, end: 72, color: "#fbbf24" }, // amber 40-60
    { start: 72, end: 36, color: "#a3e635" }, // lime 60-80
    { start: 36, end: 0, color: "#34d399" }, // emerald 80-100
  ];

  const polar = (angleDeg: number) => {
    const rad = (Math.PI * angleDeg) / 180;
    return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
  };

  const arcPath = (startAngle: number, endAngle: number) => {
    const start = polar(startAngle);
    const end = polar(endAngle);
    const largeArc = Math.abs(startAngle - endAngle) > 180 ? 1 : 0;
    // sweep flag 0 since we go from start (left) to end (right) decreasing angle
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 py-4">
      <svg
        viewBox="0 0 200 120"
        className="w-full max-w-[260px]"
        aria-label={`Fear and Greed score ${score}`}
      >
        {/* Track */}
        <path
          d={arcPath(180, 0)}
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="14"
          fill="none"
          strokeLinecap="round"
        />
        {/* Colored segments */}
        {segments.map((s, i) => (
          <path
            key={i}
            d={arcPath(s.start, s.end)}
            stroke={s.color}
            strokeWidth="14"
            fill="none"
            strokeLinecap="butt"
          />
        ))}
        {/* Needle */}
        <g
          style={{
            transform: `rotate(${angle}deg)`,
            transformOrigin: `${cx}px ${cy}px`,
            transition: "transform 600ms cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        >
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={cy - r + 6}
            stroke="white"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx={cx} cy={cy} r="6" fill="white" />
        </g>
      </svg>
      <div className="mt-2 text-center">
        <div className="text-4xl font-bold tabular-nums">{score}</div>
        <div
          className={`text-sm font-medium mt-1 ${levelColor(score)}`}
        >
          {data.level}
        </div>
        {data.vix !== undefined && (
          <div className="text-xs text-gray-400 mt-1">VIX: {data.vix}</div>
        )}
      </div>
    </div>
  );
}
