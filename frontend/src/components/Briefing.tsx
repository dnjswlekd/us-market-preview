"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API_BASE = "http://localhost:5001";

type BriefingResponse = {
  timestamp?: string;
  content?: string;
  citations?: string[];
};

export default function Briefing() {
  const [data, setData] = useState<BriefingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`${API_BASE}/api/briefing`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json: BriefingResponse) => {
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

  const hasContent = !!data?.content && data.content.trim().length > 0;

  return (
    <section className="bg-[#1c1c1e] border border-white/10 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">AI Market Briefing</h2>
        {data?.timestamp && (
          <span className="text-xs text-gray-400">
            {(() => {
              try {
                return new Date(data.timestamp).toLocaleString();
              } catch {
                return data.timestamp;
              }
            })()}
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-3 bg-white/5 rounded animate-pulse"
              style={{ width: `${60 + ((i * 13) % 35)}%` }}
            />
          ))}
        </div>
      ) : error ? (
        <div className="text-sm text-gray-400">
          Could not load briefing ({error}).
        </div>
      ) : !hasContent ? (
        <div className="text-sm text-gray-400">
          No briefing yet. Run briefing.py on the backend (set
          <code className="mx-1 px-1.5 py-0.5 bg-white/10 rounded text-xs">
            PERPLEXITY_API_KEY
          </code>
          for AI-powered output).
        </div>
      ) : (
        <>
          <article className="markdown-body text-gray-200 text-sm leading-relaxed">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {data!.content!}
            </ReactMarkdown>
          </article>

          {data?.citations && data.citations.length > 0 && (
            <div className="mt-6 pt-4 border-t border-white/10">
              <h3 className="text-xs uppercase tracking-wide text-gray-400 mb-2">
                Sources
              </h3>
              <ol className="space-y-1 text-xs text-blue-400 list-decimal list-inside">
                {data.citations.map((url, i) => (
                  <li key={i} className="truncate">
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {url}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      )}
    </section>
  );
}
