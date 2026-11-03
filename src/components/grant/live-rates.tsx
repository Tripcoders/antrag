"use client";

import { useEffect, useState } from "react";

interface RatesData {
  live: boolean;
  source: string;
  date: string | null;
  rates: { USD: number; GBP: number; CHF: number };
}

/**
 * LiveRates — a quiet strip of real ECB reference rates, pulled through our
 * own /api/rates route (free frankfurter.dev upstream, server-cached).
 * Renders as a skeleton while loading and stays truthful about whether the
 * number is live or a built-in reference.
 */
export function LiveRates() {
  const [data, setData] = useState<RatesData | null>(null);

  useEffect(() => {
    let on = true;
    fetch("/api/rates")
      .then((r) => r.json())
      .then((d) => {
        if (on) setData(d);
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, []);

  if (!data)
    return (
      <div className="mt-6 h-9 w-[330px] max-w-full animate-pulse rounded-full bg-slate-100/90" aria-hidden />
    );

  const fmt = (n: number) =>
    n.toLocaleString("de-DE", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  return (
    <div className="mt-6 inline-flex max-w-full flex-wrap items-center gap-x-2.5 gap-y-1 rounded-full border border-slate-200 bg-white py-2 pr-4 pl-3.5 text-[12.5px] shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <span className="relative flex h-2 w-2 shrink-0">
        {data.live && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        )}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${data.live ? "bg-emerald-500" : "bg-slate-300"}`} />
      </span>
      <span className="font-semibold text-slate-700">
        1 € <span className="font-normal text-slate-400">=</span>{" "}
        <span className="tabular-nums">{fmt(data.rates.USD)}</span> USD
        <span className="mx-1.5 text-slate-200">·</span>
        <span className="tabular-nums">{fmt(data.rates.GBP)}</span> GBP
        <span className="mx-1.5 text-slate-200">·</span>
        <span className="tabular-nums">{fmt(data.rates.CHF)}</span> CHF
      </span>
      <span className="text-[11px] font-medium whitespace-nowrap text-slate-400">
        {data.live ? `ECB · ${data.date}` : "Reference rates"}
      </span>
    </div>
  );
}
