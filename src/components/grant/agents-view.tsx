"use client";

import { useMemo } from "react";
import {
  IcWidget,
  IcList,
  IcAltArrowRight,
  IcSort,
  IcSortTopDown,
  IcEuro,
  IcGraphUp,
  IcSortAlpha,
  IcRocket,
  IcCheckCircleDuotone,
  IcPauseCircleDuotone,
  IcFileCheckDuotone,
  IcRocketDuotone,
  IcDocumentTextDuotone,
  IcMagnetDuotone,
  IcFilePenDuotone,
  IcPenNewSquareDuotone,
  IcEuroDuotone,
  IcShieldCheckDuotone,
  IcStarShineDuotone,
} from "@/components/icons/solar";
import { useGrant, countsOf, type Agent } from "@/lib/sim-store";
import { QUESTIONS, PORTAL_ERROR, WORK_STEPS, formatEur, SORTS } from "@/lib/grant-data";
import { deadlineInfo, fmtDateMini, fmtTime } from "@/lib/time";
import { AgentCard, segFill, stateDot } from "./agent-card";
import { AgentBuddy, AgentBuddyInline } from "./agent-buddy";
import { NeedsSidebar } from "./needs-sidebar";
import { AgentDrawer } from "./agent-drawer";
import { QuarantineBoard } from "./quarantine-board";
import { Dropdown, DropdownChevron, DropdownItem } from "./dropdown";

const barColor: Record<Agent["state"], string> = {
  needs: "bg-amber-400",
  blocked: "bg-rose-400",
  drafting: "bg-blue-600",
  complete: "bg-emerald-500",
};

/**
 * Every work step gets its own filled duotone Solar icon in the live feed —
 * the icon tells you what the agent is actually doing at a glance: reading
 * the guidelines, matching, drafting, costing, checking compliance, polish.
 */
const STEP_ICONS = [
  IcDocumentTextDuotone, // 1 · Reading the Förderrichtlinie
  IcMagnetDuotone, // 2 · Matching your project
  IcFilePenDuotone, // 3 · Drafting Ausgangslage & Bedarf
  IcPenNewSquareDuotone, // 4 · Writing Zielgruppe & Maßnahmen
  IcEuroDuotone, // 5 · Building the Kostenplan
  IcShieldCheckDuotone, // 6 · Compliance check
  IcStarShineDuotone, // 7 · Final polish
] as const;

const SORT_ICONS = {
  priority: IcSortTopDown,
  amount: IcEuro,
  progress: IcGraphUp,
  name: IcSortAlpha,
} as const;

function StatsCard() {
  const { agents, autopilot } = useGrant();
  const c = countsOf(agents);
  const writing = c.drafting;
  const ready = c.complete;
  const overall = agents.length
    ? Math.round(agents.reduce((s, a) => s + a.progress, 0) / agents.length)
    : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-700">
            {c.needs > 0 ? (
              <AgentBuddyInline size={17} />
            ) : autopilot ? (
              <IcRocket size={15} className="text-blue-600" />
            ) : (
              <span className="h-2 w-2 rounded-full bg-teal-500 transition-colors duration-500" />
            )}
            {c.needs > 0
              ? `${c.needs} agent${c.needs === 1 ? " is" : "s are"} waiting for you`
              : autopilot
                ? `Autopilot on · ${writing} agent${writing === 1 ? "" : "s"} writing now`
                : `${writing} agent${writing === 1 ? "" : "s"} writing now`}
          </div>
          <h2 className="mt-2 text-[26px] font-bold tracking-tight text-slate-900 sm:text-[30px]">
            {ready} of {c.total} applications ready
          </h2>
        </div>
        <div className="text-right">
          <div className="text-[30px] leading-none font-bold tracking-tight text-blue-600 sm:text-[34px]">
            {overall}%
          </div>
          <div className="mt-1.5 text-xs text-slate-500">overall written</div>
        </div>
      </div>

      <div className="mt-7 flex h-20 items-end gap-[4px]" aria-hidden>
        {agents.map((a) => (
          <div key={a.id} className="relative h-full flex-1">
            <div className="absolute inset-0 rounded-full bg-slate-100/80" />
            <div
              className={`absolute right-0 bottom-0 left-0 rounded-full transition-all duration-1000 ease-out ${barColor[a.state]}`}
              style={{ height: `${Math.max(6, a.progress)}%` }}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
        {(
          [
            ["Needs you", "bg-amber-400"],
            ["Blocked", "bg-rose-500"],
            ["Drafting", "bg-blue-600"],
            ["Complete", "bg-emerald-500"],
          ] as const
        ).map(([label, dot]) => (
          <span key={label} className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className={`h-2 w-2 rounded-full ${dot}`} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function FeedCard() {
  const { feed, launched } = useGrant();
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
        {/* The official live icon — the little blue worker in his app tile */}
        <img
          src="/brand/agent-live.png"
          alt=""
          aria-hidden
          draggable={false}
          className="h-[22px] w-[22px] shrink-0 select-none object-contain"
        />
        Live from the agents
      </div>
      {!launched || feed.length === 0 ? (
        <div className="mt-4 flex flex-1 items-center gap-4">
          <AgentBuddy size={52} mood="working" seed={3} />
          <p className="text-[13px] leading-snug text-slate-500">
            The agents are reading the funder guidelines…
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {feed.slice(0, 4).map((e, i) => {
            const StepIcon =
              e.kind === "step" ? STEP_ICONS[(e.step ?? 1) - 1] ?? IcDocumentTextDuotone : null;
            return (
              <li
                key={e.id}
                className="animate-feed-in flex items-start gap-3"
                style={{ animationDelay: `${i * 190}ms` }}
              >
                <span
                  className={`feed-pop flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    e.kind === "blocked"
                      ? "bg-rose-50 text-rose-500"
                      : e.kind === "finished"
                        ? "bg-emerald-50 text-emerald-600"
                        : e.kind === "doc"
                          ? "bg-teal-50 text-teal-600"
                          : e.kind === "auto"
                            ? "bg-blue-50 text-blue-600"
                            : "bg-blue-50 text-blue-600"
                  }`}
                >
                  {e.kind === "blocked" ? (
                    <IcPauseCircleDuotone size={17} />
                  ) : e.kind === "finished" ? (
                    <IcCheckCircleDuotone size={17} />
                  ) : e.kind === "doc" ? (
                    <IcFileCheckDuotone size={16} />
                  ) : e.kind === "auto" ? (
                    <IcRocketDuotone size={16} />
                  ) : StepIcon ? (
                    <StepIcon size={16} />
                  ) : (
                    <IcDocumentTextDuotone size={16} />
                  )}
                </span>
                <p className="min-w-0 flex-1 pt-1 text-[13px] leading-snug text-slate-600">
                  {e.kind === "blocked" ? (
                    <span>
                      {e.funder && <span className="font-bold text-rose-900">{e.funder} </span>}
                      <span className="font-medium text-rose-900/90">{e.text}</span>
                    </span>
                  ) : e.kind === "doc" ? (
                    <span>
                      <span className="font-semibold text-teal-700">{e.text}</span>
                    </span>
                  ) : e.kind === "auto" ? (
                    <span>
                      {e.funder && <span className="font-bold text-slate-900">{e.funder} </span>}
                      <span className="font-medium text-blue-800/80">{e.text}</span>
                    </span>
                  ) : e.kind === "finished" ? (
                    <span>
                      <span className="font-bold text-slate-900">{e.funder}</span> finished the
                      application
                    </span>
                  ) : (
                    <span>
                      <span className="font-bold text-slate-900">{e.funder}</span> moved on to{" "}
                      <span className="font-semibold text-slate-800">
                        {e.text.replace("moved on to ", "")}
                      </span>
                    </span>
                  )}
                </p>
                <span
                  className="shrink-0 pt-1.5 text-[10.5px] tabular-nums text-slate-300"
                  title={new Date(e.at).toLocaleString("en-GB")}
                >
                  {fmtTime(e.at)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function FilterBar() {
  const { filter, setFilter, mode, setMode, agents, sort, setSort } = useGrant();
  const c = countsOf(agents);
  const tabs = [
    { id: "all" as const, label: "All", count: c.total },
    { id: "needs" as const, label: "Needs you", count: c.needs },
    { id: "blocked" as const, label: "Blocked", count: c.needs + c.blocked },
    { id: "drafting" as const, label: "Drafting", count: c.drafting },
    { id: "complete" as const, label: "Complete", count: c.complete },
  ];
  const activeSort = SORTS.find((s) => s.id === sort) ?? SORTS[0];
  const SortIcon = SORT_ICONS[activeSort.id];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setFilter(t.id)}
            className={`flex cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-[15px] font-semibold transition-all duration-300 ${
              filter === t.id
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {t.label}
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums transition-colors duration-300 ${
                filter === t.id
                  ? "bg-white/20 text-white"
                  : (t.id === "needs" || t.id === "blocked") && t.count > 0
                    ? t.id === "needs"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-rose-100 text-rose-600"
                    : "text-slate-400"
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Sort and cards/matrix apply to the card views — the quarantine
          board has its own order, so they step aside while it is open. */}
      {filter !== "blocked" && (
        <div className="flex items-center gap-2.5">
        {/* Sort dropdown card */}
        <Dropdown
          label="Sort agents"
          panelWidth="w-[252px]"
          align="right"
          trigger={(open) => (
            <span
              className={`flex items-center gap-2 rounded-full border bg-white py-2 pr-2.5 pl-3.5 text-[15px] font-semibold transition-colors duration-300 ${
                open ? "border-blue-300 bg-blue-50/50" : "border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              <IcSort size={14} className={open ? "text-blue-600" : "text-slate-400"} />
              <span className="hidden sm:inline">Sort ·</span> {activeSort.label}
              <DropdownChevron open={open} />
            </span>
          )}
        >
          {(close) => (
            <>
              {SORTS.map((s, i) => {
                const Icon = SORT_ICONS[s.id];
                return (
                  <DropdownItem
                    key={s.id}
                    index={i}
                    active={s.id === sort}
                    onClick={() => {
                      setSort(s.id);
                      close();
                    }}
                    icon={
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                          s.id === sort ? "bg-blue-50 text-blue-600" : "bg-slate-100 text-slate-400"
                        }`}
                      >
                        <Icon size={15} />
                      </span>
                    }
                    title={s.label}
                    subtitle={s.hint}
                  />
                );
              })}
            </>
          )}
        </Dropdown>

        {/* Cards / Matrix */}
        <div className="flex items-center rounded-full border border-slate-200 bg-white p-1">
          <button
            onClick={() => setMode("cards")}
            aria-pressed={mode === "cards"}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[15px] font-semibold transition-all duration-300 ${
              mode === "cards" ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <IcWidget size={15} />
            Cards
          </button>
          <button
            onClick={() => setMode("matrix")}
            aria-pressed={mode === "matrix"}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[15px] font-semibold transition-all duration-300 ${
              mode === "matrix" ? "bg-blue-50 text-blue-700" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <IcList size={15} />
            Matrix
          </button>
        </div>
        </div>
      )}
    </div>
  );
}

function statusTextMatrix(a: Agent) {
  switch (a.state) {
    case "drafting":
      return { text: `Step ${a.step} of 7 · ${WORK_STEPS[a.step - 1].name}`, cls: "text-slate-500" };
    case "needs":
      return { text: QUESTIONS[a.question ?? 0].text, cls: "text-amber-700" };
    case "blocked":
      return { text: PORTAL_ERROR, cls: "text-rose-600" };
    case "complete":
      return { text: "Application ready for review", cls: "text-slate-400" };
  }
}

function statusChipMatrix(a: Agent) {
  if (a.state === "needs")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Needs answer
      </span>
    );
  if (a.state === "blocked")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-rose-600">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        Error · Retry
      </span>
    );
  if (a.state === "complete")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Complete
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-blue-700">
      <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
      Drafting
    </span>
  );
}

function MatrixView({ rows, onOpen }: { rows: Agent[]; onOpen: (id: number) => void }) {
  const highlightAgentId = useGrant((s) => s.highlightAgentId);
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] tracking-wider text-slate-400 uppercase">
              <th className="px-6 py-4 font-semibold">Agent</th>
              <th className="px-4 py-4 font-semibold">Now doing</th>
              <th className="px-4 py-4 font-semibold">Requested</th>
              <th className="px-4 py-4 font-semibold">Deadline</th>
              <th className="px-4 py-4 font-semibold">Progress</th>
              <th className="px-4 py-4 font-semibold">Status</th>
              <th className="w-10 px-4 py-4" />
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => {
              const st = statusTextMatrix(a);
              const hot = highlightAgentId === a.id;
              return (
                <tr
                  key={a.id}
                  onClick={() => onOpen(a.id)}
                  className={`cursor-pointer border-b border-slate-50 transition-colors duration-200 last:border-0 hover:bg-slate-50/80 ${
                    a.state === "needs" ? "bg-amber-50/50" : ""
                  } ${hot ? "agent-pulse-row" : ""}`}
                >
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        <AgentBuddy size={30} float={false} seed={a.id} className="ml-0.5" />
                        <span
                          className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${stateDot[a.state]}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-bold text-slate-900">{a.funder}</div>
                        <div className="truncate text-xs text-slate-500">{a.program}</div>
                      </div>
                    </div>
                  </td>
                  <td className={`max-w-[240px] truncate px-4 py-4 text-[13px] font-medium ${st.cls}`}>
                    {st.text}
                  </td>
                  <td className="px-4 py-4 font-semibold whitespace-nowrap tabular-nums text-slate-900">
                    {formatEur(a.amount)}
                  </td>
                  <td className="px-4 py-4">
                    {(() => {
                      const dl = deadlineInfo(a.closesIn);
                      return (
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <span className="text-[13px] font-semibold tabular-nums text-slate-700">
                            {fmtDateMini(dl.date)}
                          </span>
                          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${dl.chipCls}`}>
                            {dl.chip}
                          </span>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ease-out ${segFill[a.state]}`}
                          style={{ width: `${a.progress}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-slate-500">{Math.round(a.progress)}%</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">{statusChipMatrix(a)}</td>
                  <td className="px-4 py-4">
                    <IcAltArrowRight size={15} className="text-slate-300" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AgentsView() {
  const { agents, filter, mode, sort, openAgent } = useGrant();

  const sorted = useMemo(() => {
    const rank: Record<Agent["state"], number> = { needs: 0, blocked: 1, drafting: 2, complete: 3 };
    const arr = [...agents];
    switch (sort) {
      case "amount":
        return arr.sort((x, y) => y.amount - x.amount);
      case "progress":
        return arr.sort((x, y) => y.progress - x.progress);
      case "name":
        return arr.sort((x, y) => x.funder.localeCompare(y.funder));
      default:
        return arr.sort((x, y) => rank[x.state] - rank[y.state]);
    }
  }, [agents, sort]);

  const rows = filter === "all" ? sorted : sorted.filter((a) => a.state === filter);

  return (
    <div className="stagger mx-auto max-w-[1480px] px-5 py-8 sm:px-8">
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="stagger min-w-0">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <StatsCard />
            <FeedCard />
          </div>

          {/* z-30 keeps the sort dropdown card above the animated card grid below */}
          <div className="relative z-30 mt-8">
            <FilterBar />
          </div>

          <div className="relative z-0 mt-6">
            {filter === "blocked" ? (
              <QuarantineBoard onOpenAgent={openAgent} />
            ) : mode === "matrix" ? (
              <MatrixView rows={rows} onOpen={openAgent} />
            ) : (
              <div className="stagger-grid grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {rows.map((a) => (
                  <AgentCard key={a.id} a={a} onOpen={openAgent} />
                ))}
              </div>
            )}
            {filter !== "blocked" && rows.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 p-12 text-center text-sm text-slate-400">
                No agents in this state right now.
              </div>
            )}
          </div>
        </div>

        <NeedsSidebar onOpenAgent={openAgent} />
      </div>

      <AgentDrawer />
    </div>
  );
}
