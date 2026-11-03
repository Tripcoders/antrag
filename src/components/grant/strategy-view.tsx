"use client";

import { IcBranching, IcMagnet, IcBuildings, IcRoute, IcCrown, IcShieldCheck, IcFolderOpen, IcAltArrowRight } from "@/components/icons/solar";
import { STRATEGIES, PROJECT_NAME, TOTAL_BUDGET, formatEur, type Strategy } from "@/lib/grant-data";
import { useGrant } from "@/lib/sim-store";
import { AgentBuddy, AgentBuddyInline } from "./agent-buddy";
import { LiveRates } from "./live-rates";

const META: Record<string, { icon: typeof IcBranching; tile: string; bar: string; num: string }> = {
  split: {
    icon: IcBranching,
    tile: "bg-cyan-50 text-cyan-600 ring-cyan-100",
    bar: "from-cyan-500 to-cyan-400",
    num: "text-cyan-700",
  },
  anchor: {
    icon: IcMagnet,
    tile: "bg-blue-50 text-blue-600 ring-blue-100",
    bar: "from-blue-600 to-blue-400",
    num: "text-blue-700",
  },
  single: {
    icon: IcBuildings,
    tile: "bg-slate-100 text-slate-700 ring-slate-200/80",
    bar: "from-slate-700 to-slate-500",
    num: "text-slate-800",
  },
  sequential: {
    icon: IcRoute,
    tile: "bg-teal-50 text-teal-600 ring-teal-100",
    bar: "from-teal-600 to-teal-400",
    num: "text-teal-700",
  },
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

function StrategyCard({ s, index }: { s: Strategy; index: number }) {
  const { selectedStrategy, selectStrategy, launch } = useGrant();
  const selected = selectedStrategy === s.id;
  const meta = META[s.id] ?? META.anchor;
  const Icon = meta.icon;

  return (
    <article
      onClick={() => selectStrategy(s.id)}
      className={`group relative flex cursor-pointer flex-col rounded-[24px] border-2 bg-white p-6 outline-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-7 ${
        selected
          ? "border-blue-600 shadow-[0_24px_48px_-16px_rgba(37,99,235,0.22)]"
          : "border-slate-200 hover:border-slate-300 hover:shadow-[0_18px_40px_-26px_rgba(15,23,42,0.16)]"
      }`}
    >
      {/* Headline row: icon tile, title, share */}
      <div className="flex items-start gap-4 sm:gap-5">
        <div
          className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl ring-1 sm:h-14 sm:w-14 ${meta.tile}`}
        >
          <Icon size={26} className="sm:!h-[27px] sm:!w-[27px]" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h2 className="text-[20px] leading-7 font-bold tracking-tight text-slate-900 sm:text-[22px]">
              {s.title}
            </h2>
            {s.bestFit && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 ring-1 ring-blue-100">
                <IcCrown size={13} />
                Best fit
              </span>
            )}
          </div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{s.description}</p>
        </div>
        <div className="shrink-0 pt-0.5 text-right">
          <div className={`text-[30px] leading-none font-bold tracking-tight sm:text-[34px] ${meta.num}`}>
            {s.percent}%
          </div>
          <div className="mt-1.5 text-[11px] leading-none font-medium whitespace-nowrap text-slate-400">
            of {formatEur(TOTAL_BUDGET)}
          </div>
        </div>
      </div>

      {/* Coverage */}
      <div className="mt-6 rounded-2xl bg-slate-50/90 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-slate-600">
            <span className="font-bold text-slate-900">{formatEur(s.covered)}</span> covered
          </span>
          {s.gap < 0 ? (
            <span className="inline-flex items-center rounded-full bg-rose-100/80 px-2.5 py-1 text-xs font-bold text-rose-600">
              {formatEur(s.gap).replace("-", "−")} gap
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-emerald-100/80 px-2.5 py-1 text-xs font-bold text-emerald-700">
              Fully funded
            </span>
          )}
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-700 ease-out ${meta.bar}`}
            style={{ width: `${Math.min(100, s.percent)}%` }}
          />
        </div>
      </div>

      {/* Funding mix */}
      <div className="mt-5 flex-1">
        <div className="text-[10.5px] font-bold tracking-[0.08em] text-slate-400 uppercase">Funding mix</div>
        <ul className="mt-1">
          {s.funders.map((f) => (
            <li
              key={f.name + f.program}
              className="-mx-1.5 flex items-center gap-3 rounded-xl px-1.5 py-2 transition-colors duration-200 hover:bg-slate-50"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10.5px] font-bold text-slate-500">
                {initialsOf(f.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-[13.5px] font-semibold text-slate-900">{f.name}</span>
                  {f.anchor && (
                    <span className="inline-flex items-center rounded-full bg-cyan-100/70 px-2 py-0.5 text-[10.5px] font-bold text-teal-700">
                      Anchor
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-slate-400">{f.program}</p>
              </div>
              <span className="shrink-0 text-[13.5px] font-bold tabular-nums text-slate-900">
                {formatEur(f.amount)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Launch */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          launch(s.id);
        }}
        className={`group/btn mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition-all duration-300 active:scale-[0.99] ${
          selected
            ? "bg-blue-600 text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,0.55)] hover:bg-blue-700 hover:shadow-[0_14px_28px_-10px_rgba(37,99,235,0.5)]"
            : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        }`}
      >
        <AgentBuddyInline size={18} />
        Launch 40 agents
        <IcAltArrowRight
          size={15}
          className={`transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-x-1 ${
            selected ? "text-white" : "text-slate-400"
          }`}
        />
      </button>
      <span className="sr-only">{`Strategy option ${index + 1}`}</span>
    </article>
  );
}

export function StrategyView() {
  return (
    <div className="stagger mx-auto max-w-[1240px] px-5 pt-10 pb-12 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <IcFolderOpen size={14} className="text-blue-500" />
            {PROJECT_NAME}
          </div>
          <h1 className="mt-5 text-[36px] leading-[1.08] font-bold tracking-tight text-slate-900 sm:text-[44px]">
            How should we fund{" "}
            <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-[#235EE7] to-[#25CAE5] bg-clip-text text-transparent">
              {formatEur(TOTAL_BUDGET)}
            </span>
            ?
          </h1>
          <p className="mt-5 max-w-[600px] text-[15px] leading-relaxed text-slate-500">
            Four ways to cover the project budget. Choose one and 40 writing agents draft every
            application in parallel. You only step in when they need you.
          </p>
          {/* Real ECB reference rates, pulled live through our own API */}
          <div className="animate-fade-in">
            <LiveRates />
          </div>
        </div>
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)]">
          <AgentBuddy size={44} mood="happy" seed={11} />
          <div>
            <div className="text-sm font-bold text-slate-900">Agents ready</div>
            <div className="mt-0.5 text-xs text-slate-500">Avg. 4 days to submission-ready</div>
          </div>
        </div>
      </div>

      {/* Four big blocks — two by two on desktop */}
      <div className="stagger-grid mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {STRATEGIES.map((s, i) => (
          <StrategyCard key={s.id} s={s} index={i} />
        ))}
      </div>

      <p className="mt-10 flex items-center justify-center gap-2 text-sm text-slate-500">
        <IcShieldCheck size={15} className="text-blue-500" />
        Every draft is reviewed by a grant expert before submission.
      </p>
    </div>
  );
}
