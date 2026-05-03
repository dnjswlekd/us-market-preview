"use client";

import { useEffect, useState } from "react";

const API_BASE = "http://localhost:5001";

type SectorEntry = {
  name?: string;
  change?: number;
  performance?: number;
};

type SectorMap = Record<string, SectorEntry | number>;

function tileColor(change: number) {
  // Map change% (-3..+3) onto a red->neutral->emerald scale
  const clamped = Math.max(-3, Math.min(3, change));
  if (clamped > 1.5) return "bg-emerald-500/30 text-emerald-100 border-emerald-400/40";
  if (clamped > 0.5) return "bg-emerald-500/20 text-emerald-200 border-emerald-400/30";
  if (clamped > 0) return "bg-emerald-500/10 text-emerald-300 border-emerald-400/20";
  if (clamped > -0.5) return "bg-red-500/10 text-red-300 border-red-400/20";
  if (clamped > -1.5) return "bg-red-500/20 text-red-200 border-red-400/30";
  return "bg-red-500/30 text-red-100 border-red-400/40";
}

function normalize(raw: SectorMap): Array<{ key: string; name: string; change: number }> {
  return Object.entries(raw).map(([key, value]) => {
    if (typeof value === "number") {
      return { key, name: key, change: value };
    }
    const change =
      typeof value?.change === "number"
        ? value.change
        : typeof value?.performance === "number"
        ? value.performance
        : 0;
    return {
      key,
      name: value?.name ?? key,
      change,
    };
  });
}

export default function SectorHeatmap() {
  const [data, setData] = useState<SectorMap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${API_BASE}/api/sector-heatmap`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        setData(json ?? {});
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

  const entries = data ? normalize(data) : [];

  return (
    <div className="bg-[#1c1c1e] border border-white/10 rounded-2xl p-5 flex flex-col">
      <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wide">
        Sector Heatmap
      </h3>

      {loading ? (
        <div className="grid grid-cols-2 gap-2 mt-4 flex-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-14 rounded-lg bg-white/5 animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center py-10 text-sm text-gray-400 text-center">
          Could not load sector data.
        </div>
      ) : entries.length === 0 ? (
        <div className="flex-1 flex items-center justify-center py-10 text-sm text-gray-400 text-center">
          No sector data yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 mt-4 flex-1">
          {entries.map((s) => (
            <div
              key={s.key}
              className={`rounded-lg border p-3 flex flex-col justify-between ${tileColor(
                s.change
              )}`}
            >
              <div className="text-xs font-medium truncate">{s.name}</div>
              <div className="text-sm font-semibold tabular-nums mt-1">
                {s.change >= 0 ? "+" : ""}
                {s.change.toFixed(2)}%
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
