"use client";

import {
  IcShieldCheck,
  IcFolderOpen,
  IcAltArrowRight,
} from "@/components/icons/solar";
import {
  IcSplitDuotone,
  IcAnchorDuotone,
  IcSingleDuotone,
  IcSequentialDuotone,
} from "@/components/icons/solar-duotone";
import { OriginButton } from "@/components/ui/origin-button";
import { STRATEGIES, PROJECT_NAME, TOTAL_BUDGET, formatEur, type Strategy } from "@/lib/grant-data";
import { useGrant } from "@/lib/sim-store";
import { snack } from "./snackbar";
import { AgentBuddy, AgentBuddyInline } from "./agent-buddy";

/*
 * Duo-tone Solar icons, bare — no background tile, no gradients. Each
 * glyph carries two tones of the one hue the card assumes: a solid body
 * and a softened 38% layer of that same currentColor.
 */
const META: Record<string, { icon: typeof IcAnchorDuotone; iconCls: string; bar: string; num: string }> = {
  split: {
    icon: IcSplitDuotone,
    iconCls: "text-cyan-500",
    bar: "bg-cyan-500",
    num: "text-cyan-700",
  },
  anchor: {
    icon: IcAnchorDuotone,
    iconCls: "text-blue-600",
    bar: "bg-blue-600",
    num: "text-blue-700",
  },
  single: {
    icon: IcSingleDuotone,
    iconCls: "text-slate-700",
    bar: "bg-slate-700",
    num: "text-slate-800",
  },
  sequential: {
    icon: IcSequentialDuotone,
    iconCls: "text-teal-500",
    bar: "bg-teal-600",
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
  const { selectedStrategy, selectStrategy, launch, launching } = useGrant();
  const selected = selectedStrategy === s.id;
  const thisLaunching = launching && selected;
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
      {/* Headline row: duo-tone icon, title, share — the glyph stands bare
          on the card, two tones of one hue carrying the identity alone. */}
      <div className="flex items-start gap-4 sm:gap-5">
        <Icon size={30} className={`mt-0.5 shrink-0 ${meta.iconCls}`} />
        <div className="min-w-0 flex-1 pt-0.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h2 className="text-[20px] leading-7 font-bold tracking-tight text-slate-900 sm:text-[22px]">
              {s.title}
            </h2>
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
          <span className="text-[14.5px] font-semibold text-slate-600">
            <span className="font-bold text-slate-900">{formatEur(s.covered)}</span> covered
          </span>
          {s.gap < 0 ? (
            <span className="inline-flex items-center rounded-full bg-rose-100/80 px-3 py-1 text-[14px] font-bold text-rose-600">
              {formatEur(s.gap).replace("-", "−")} gap
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-emerald-100/80 px-3 py-1 text-[14px] font-bold text-emerald-700">
              Fully funded
            </span>
          )}
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            className={`h-full rounded-full transition-[width] duration-700 ease-out ${meta.bar}`}
            style={{ width: `${Math.min(100, s.percent)}%` }}
          />
        </div>
      </div>

      {/* Funding mix */}
      <div className="mt-5 flex-1">
        <div className="text-[12.5px] font-bold tracking-[0.08em] text-slate-400 uppercase">Funding mix</div>
        <ul className="mt-1.5">
          {s.funders.map((f) => (
            <li
              key={f.name + f.program}
              className="-mx-1.5 flex items-center gap-3 rounded-xl px-1.5 py-2.5 transition-colors duration-200 hover:bg-slate-50"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[12px] font-bold text-slate-500">
                {initialsOf(f.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="truncate text-[15.5px] font-semibold text-slate-900">{f.name}</span>
                  {f.anchor && (
                    <span className="inline-flex items-center rounded-full bg-cyan-100/70 px-2 py-0.5 text-[12.5px] font-bold text-teal-700">
                      Anchor
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[14px] text-slate-400">{f.program}</p>
              </div>
              <span className="shrink-0 text-[15.5px] font-bold tabular-nums text-slate-900">
                {formatEur(f.amount)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Launch — the click asks the server for everything the agents will
          load: the button spins, the fetched data hydrates the store, and
          the app transitions to the agents view on its own. */}
      <OriginButton
        variant={selected ? "primary" : "outline"}
        loading={thisLaunching}
        disabled={launching && !thisLaunching}
        onClick={(e) => {
          e.stopPropagation();
          launch(s.id).then((ok) => {
            if (!ok) {
              snack({
                tone: "error",
                title: "Launch failed",
                description: "The funder data could not be fetched. Please try again.",
              });
            }
          });
        }}
        className="group/btn mt-6 w-full rounded-xl py-3 font-bold"
      >
        {!thisLaunching && <AgentBuddyInline size={18} />}
        {thisLaunching ? "Fetching funder data…" : "Launch agents"}
        {!thisLaunching && (
          <IcAltArrowRight
            size={15}
            className="opacity-60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/btn:translate-x-1"
          />
        )}
      </OriginButton>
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
            <span className="text-blue-600">
              {formatEur(TOTAL_BUDGET)}
            </span>
            ?
          </h1>
          <p className="mt-5 max-w-[600px] text-[15px] leading-relaxed text-slate-500">
            Four ways to cover the project budget. Choose one and the writing agents draft every
            application in parallel. You only step in when they need you.
          </p>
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
