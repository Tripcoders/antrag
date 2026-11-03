"use client";

import { useEffect, useState } from "react";

interface FunderData {
  live: boolean;
  title?: string;
  extract?: string;
  thumbnail?: string | null;
  url?: string | null;
}

/**
 * FunderIntel — real information about the funder, pulled live from the
 * free Wikipedia REST API through our own /api/funder route (server-side
 * cached, de- then en-language fallback). If the network or the API is
 * unavailable the section quietly disappears — the drawer never breaks.
 */
export function FunderIntel({ funder }: { funder: string }) {
  const [data, setData] = useState<FunderData | null>(null);

  useEffect(() => {
    let on = true;
    fetch(`/api/funder?q=${encodeURIComponent(funder)}`)
      .then((r) => r.json())
      .then((d) => {
        if (on) setData(d);
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [funder]);

  // While loading — a whisper of a skeleton, same footprint as the card.
  if (!data)
    return (
      <div className="mt-8" aria-hidden>
        <div className="h-4 w-32 rounded bg-slate-100" />
        <div className="mt-3 flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="h-14 w-14 shrink-0 rounded-lg bg-slate-100" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-2.5 w-full rounded bg-slate-100" />
            <div className="h-2.5 w-11/12 rounded bg-slate-100" />
            <div className="h-2.5 w-2/3 rounded bg-slate-100" />
          </div>
        </div>
      </div>
    );

  // Nothing found (offline, or a funder without an article) — stay quiet.
  if (!data.extract) return null;

  return (
    <div className="animate-rise-sm mt-8">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-bold text-slate-900">About {data.title ?? funder}</h3>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600 ring-1 ring-emerald-100">
          <span className="h-1 w-1 rounded-full bg-emerald-500" />
          Live
        </span>
      </div>
      <div className="mt-3 flex gap-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {data.thumbnail && (
          <img
            src={data.thumbnail}
            alt=""
            draggable={false}
            className="h-14 w-14 shrink-0 rounded-lg border border-slate-100 object-cover"
          />
        )}
        <div className="min-w-0">
          <p className="line-clamp-4 text-[12.5px] leading-relaxed text-slate-600">{data.extract}</p>
          {data.url && (
            <a
              href={data.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-blue-600 transition-colors duration-300 hover:text-blue-700"
            >
              Read on Wikipedia
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M7 17 17 7" />
                <path d="M8 7h9v9" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
