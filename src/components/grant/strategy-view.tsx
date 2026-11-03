"use client";

import { FolderOpen, Rocket, ArrowRight, Award, Users } from "lucide-react";
import { STRATEGIES, PROJECT_NAME, TOTAL_BUDGET, formatEur, Strategy } from "@/lib/grant-data";
import { useGrant } from "@/lib/sim-store";

function StrategyCard({ s, index }: { s: Strategy; index: number }) {
  const { selectedStrategy, selectStrategy, launch } = useGrant();
  const selected = selectedStrategy === s.id;

  return (
    <article
      onClick={() => selectStrategy(s.id)}
      className={`flex cursor-pointer flex-col rounded-2xl border-2 bg-white p-6 transition-all duration-150 ${
        selected
          ? "border-blue-600 shadow-[0_8px_24px_-8px_rgba(37,99,235,0.25)]"
          : "border-slate-200 hover:border-slate-300 hover:shadow-sm"
      }`}
      data-index={index}
    >
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-[19px] leading-7 font-bold whitespace-nowrap text-slate-900">{s.title}</h2>
        {s.bestFit && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700">
            <Award className="h-3.5 w-3.5" />
            Best fit
          </span>
        )}
      </div>

      <p className="mt-3 min-h-[60px] text-[13.5px] leading-relaxed text-slate-500">{s.description}</p>

      <div className="mt-5 rounded-xl bg-slate-50 p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-3xl font-extrabold tracking-tight text-slate-900">{s.percent}%</span>
          <span className="text-xs text-slate-500">of {formatEur(TOTAL_BUDGET)}</span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div className="h-full rounded-full bg-blue-600" style={{ width: `${s.percent}%` }} />
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[13px] leading-snug font-semibold text-slate-800">
            {formatEur(s.covered)}
            <br />
            covered
          </span>
          {s.gap < 0 ? (
            <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-1 text-xs font-semibold text-rose-600">
              {formatEur(s.gap).replace("-", "−")} gap
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              Fully funded
            </span>
          )}
        </div>
      </div>

      <ul className="mt-5 flex-1 space-y-3.5">
        {s.funders.map((f) => (
          <li key={f.name + f.program} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[13.5px] font-semibold text-slate-900">{f.name}</span>
                {f.anchor && (
                  <span className="inline-flex items-center rounded-full bg-cyan-100 px-2 py-0.5 text-[11px] font-semibold text-teal-700">
                    Anchor
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500">{f.program}</p>
            </div>
            <span className="shrink-0 text-[13.5px] font-semibold text-slate-900">{formatEur(f.amount)}</span>
          </li>
        ))}
      </ul>

      <button
        onClick={(e) => {
          e.stopPropagation();
          launch(s.id);
        }}
        className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors ${
          selected
            ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700"
            : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
        }`}
      >
        <Rocket className={`h-4 w-4 ${selected ? "text-white" : "text-blue-600"}`} />
        Launch 40 agents
        <ArrowRight className="h-4 w-4" />
      </button>
    </article>
  );
}

export function StrategyView() {
  return (
    <div className="mx-auto max-w-[1480px] px-5 pt-10 pb-8 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-600">
            <FolderOpen className="h-4 w-4" />
            {PROJECT_NAME}
          </div>
          <h1 className="mt-4 text-[38px] leading-[1.1] font-extrabold tracking-tight text-slate-900 sm:text-[46px]">
            How should we fund{" "}
            <br className="hidden sm:block" />
            {formatEur(TOTAL_BUDGET)}?
          </h1>
          <p className="mt-5 max-w-[600px] text-[15px] leading-relaxed text-slate-500">
            Four ways to cover the project budget. Choose one and 40 writing agents draft every
            application in parallel. You only step in when they need you.
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50">
            <Users className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">40 agents ready</div>
            <div className="text-xs text-slate-500">Avg. 4 days to submission-ready</div>
          </div>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
        {STRATEGIES.map((s, i) => (
          <StrategyCard key={s.id} s={s} index={i} />
        ))}
      </div>

      <p className="mt-10 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Rocket className="h-4 w-4 text-blue-500" />
        Every draft is reviewed by a grant expert before submission.
      </p>
    </div>
  );
}
