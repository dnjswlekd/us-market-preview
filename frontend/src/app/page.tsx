"use client";

import { useEffect, useState } from "react";
import MarketOverview from "@/components/MarketOverview";
import FearGreedGauge from "@/components/FearGreedGauge";
import TopPicks from "@/components/TopPicks";
import Prediction from "@/components/Prediction";
import Briefing from "@/components/Briefing";
import SectorHeatmap from "@/components/SectorHeatmap";

const API_BASE = "http://localhost:5001";

function Header() {
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/api/market-data`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        const ts = data?.timestamp;
        if (ts) {
          try {
            setUpdatedAt(new Date(ts).toLocaleString());
          } catch {
            setUpdatedAt(ts);
          }
        } else {
          setUpdatedAt(new Date().toLocaleString());
        }
      })
      .catch(() => {
        if (!cancelled) setUpdatedAt(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
          US Market Preview
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Real-time overview, smart-money picks, and AI briefing.
        </p>
      </div>
      <div className="text-right">
        <span className="inline-flex items-center gap-2 text-xs text-gray-400 bg-white/5 border border-white/10 rounded-full px-3 py-1">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          {updatedAt ? `Last updated: ${updatedAt}` : "Connecting..."}
        </span>
      </div>
    </header>
  );
}

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-6 space-y-6">
      <Header />
      <MarketOverview />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <FearGreedGauge />
        <Prediction />
        <SectorHeatmap />
      </div>
      <TopPicks />
      <Briefing />
    </div>
  );
}
