"use client";

import { useRouter } from "next/navigation";
import { OriginButton } from "@/components/ui/origin-button";
import {
  IcAltArrowRight,
  IcCheckCircle,
  IcDangerTriangle,
  IcDocumentText,
  IcQuestion,
  IcRocket,
} from "@/components/icons/solar";
import {
  IcSplitDuotone,
  IcAnchorDuotone,
  IcSingleDuotone,
  IcSequentialDuotone,
} from "@/components/icons/solar-duotone";
import { useGrant, countsOf, type CardFilter, type FeedEvent } from "@/lib/sim-store";
import { openActionable } from "@/lib/deep-link";
import { STRATEGIES, TOTAL_BUDGET, WORK_STEPS, formatEur, type Strategy } from "@/lib/grant-data";
import { deadlineDate, deadlineInfo, fmtDateMini, fmtTime } from "@/lib/time";
import { AgentBuddy } from "./agent-buddy";
import { FeedIcon, feedChipCls, feedMessage } from "./feed-shared";

/*
 * PlanOverview — the Strategy tab after launch.
 *
 * Once a funding plan is selected and the agents are running, this page
 * replaces plan selection: it is the home of the plan you are on — what
 * it comprises, what is happening inside it, how close the work is to
 * done, what to expect, what can block it, and the agents' own welcome
 * walkthrough of how to work with them.
 */

/** Duo-tone Solar icons per plan — shared voice with the selection cards. */
export const META: Record<
  string,
  { icon: typeof IcAnchorDuotone; iconCls: string; bar: string; num: string }
> = {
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

/** The agents' walkthrough — what the plan entails and how to work with them. */
const WALKTHROUGH = [
  {
    n: "01",
    title: "We draft",
    text: "Every application is written section by section against its funder's guidelines — all of them in parallel.",
  },
  {
    n: "02",
    title: "We ask",
    text: "When a decision is yours to make, we pause ourselves. The question lands under Needs you and waits.",
  },
  {
    n: "03",
    title: "You answer",
    text: "One answer and we continue exactly where we stopped — every step traced in the activity log.",
  },
] as const;

/** Agent tips — the small habits that keep the whole plan moving. */
const TIPS = [
  "Answer the amber questions first — one answer unblocks a whole drafting step.",
  "Verify documents early; agents can't finish compliance without them.",
  "Autopilot clears routine questions, retries and document checks — every action stays logged.",
] as const;

/* A quiet section card shared by every panel below. */
function Panel({
  title,
  hint,
  children,
  className,
}: {
  title: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-7 ${
        className ?? ""
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-slate-900">{title}</h2>
        {hint && <span className="text-[11px] font-semibold text-slate-400">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

/* One "what to expect" line in the timeline. */
function TimelineRow({
  tone,
  title,
  sub,
  chip,
  chipCls,
  onClick,
}: {
  tone: string;
  title: string;
  sub: string;
  chip?: string;
  chipCls?: string;
  onClick?: () => void;
}) {
  return (
    <li
      onClick={onClick}
      className={`-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors duration-200 ${
        onClick ? "cursor-pointer hover:bg-slate-50" : ""
      }`}
    >
      <span className={`h-2 w-2 shrink-0 rounded-full ${tone}`} />
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-bold text-slate-900">{title}</div>
        <div className="mt-0.5 truncate text-[12px] text-slate-500">{sub}</div>
      </div>
      {chip && (
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${chipCls ?? "bg-slate-100 text-slate-500"}`}
        >
          {chip}
        </span>
      )}
    </li>
  );
}

/* One "things that can block" row — always deep-linked to its actionable. */
function BlockerRow({
  icon: Icon,
  iconCls,
  tileCls,
  label,
  count,
  onClick,
}: {
  icon: typeof IcQuestion;
  iconCls: string;
  tileCls: string;
  label: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <li>
      <button
        onClick={onClick}
        className="group -mx-2 flex w-full cursor-pointer items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors duration-200 hover:bg-slate-50"
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tileCls}`}
        >
          <Icon size={16} className={iconCls} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13.5px] font-bold text-slate-900">{label}</span>
          <span className="block text-[12px] text-slate-500">
            {count > 0 ? "Open them in the agents view" : "Nothing waiting right now"}
          </span>
        </span>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
            count > 0 ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-400"
          }`}
        >
          {count}
        </span>
        <IcAltArrowRight
          size={14}
          className="shrink-0 text-slate-300 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-blue-500"
        />
      </button>
    </li>
  );
}

export function PlanOverview() {
  const router = useRouter();
  const { agents, feed, docs, selectedStrategy, setView, setFilter } = useGrant();
  const plan: Strategy = STRATEGIES.find((s) => s.id === selectedStrategy) ?? STRATEGIES[1];
  const meta = META[plan.id] ?? META.anchor;
  const PlanIcon = meta.icon;

  const c = countsOf(agents);
  const overall = agents.length
    ? Math.round(agents.reduce((s, a) => s + a.progress, 0) / agents.length)
    : 0;
  const waiting = agents.filter((a) => a.state === "needs" || a.state === "blocked");
  const pendingDocs = docs.filter((d) => d.status !== "verified");
  const open = agents.filter((a) => a.state !== "complete");
  const nextClose = open.length ? Math.min(...open.map((a) => a.closesIn)) : null;
  const fundersInPlay = new Set(agents.map((a) => a.funder)).size;
  const stepCounts = WORK_STEPS.map((_, i) =>
    agents.filter((a) => a.step === i + 1 && a.state !== "complete").length
  );

  /** Deep link: every blocker row opens its exact filter in the agents view. */
  const goAgents = (filter?: CardFilter) => {
    if (filter) setFilter(filter);
    setView("agents");
  };

  /** Deep link: an activity line opens the agent it happened on — the
   * exact tab, the pulsing card and the drawer with the details. */
  const openEvent = (e: FeedEvent) => openActionable(e);

  return (
    <div className="stagger mx-auto max-w-[1240px] px-5 pt-10 pb-12 sm:px-8">
      {/* ── Plan header — the plan you are on ────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-blue-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <IcRocket size={14} className="text-blue-500" />
            Your funding plan
          </div>
          <div className="mt-5 flex items-start gap-4 sm:gap-5">
            <PlanIcon size={34} className={`mt-1.5 shrink-0 ${meta.iconCls}`} />
            <div className="min-w-0">
              <h1 className="text-[34px] leading-[1.06] font-bold tracking-tight text-slate-900 sm:text-[42px]">
                {plan.title}
              </h1>
              <p className="mt-2.5 max-w-[560px] text-[15px] leading-relaxed text-slate-500">
                {plan.description}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {plan.gap < 0 ? (
              <span className="inline-flex items-center rounded-full bg-rose-100/80 px-3 py-1 text-[12.5px] font-bold text-rose-600">
                {formatEur(plan.gap).replace("-", "−")} gap
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-emerald-100/80 px-3 py-1 text-[12.5px] font-bold text-emerald-700">
                Fully funded
              </span>
            )}
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[12.5px] font-semibold text-slate-600">
              {plan.funders.length} funder{plan.funders.length === 1 ? "" : "s"}
            </span>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[12.5px] font-semibold text-slate-600">
              {c.total} applications in parallel
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50/70 px-3 py-1 text-[12.5px] font-semibold text-teal-700">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal-500" />
              </span>
              Agents running
            </span>
          </div>
        </div>

        {/* Live status — overall written, at a glance. While drafting work
            is running, the card wears the working stroke: the same comet of
            light the drafting agent cards wear, so "agents are working" is
            an animation you can see from the plan itself. */}
        <div
          style={{ "--ring-radius": "25px" } as React.CSSProperties}
          className={`relative flex items-center gap-4 rounded-[24px] border border-slate-200 bg-white px-6 py-5 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)] ${
            c.drafting > 0 ? "working-ring" : ""
          }`}
        >
          <AgentBuddy size={48} mood="happy" seed={5} />
          <div>
            <div className="text-sm font-bold text-slate-900">Agents running</div>
            <div className="mt-0.5 text-xs text-slate-500">
              {c.drafting} drafting · {c.complete} ready
              {c.needs + c.blocked > 0 ? ` · ${c.needs + c.blocked} waiting` : ""}
            </div>
          </div>
          <div className="ml-1 border-l border-slate-100 pl-5 text-right">
            <div className="text-[26px] leading-none font-bold tracking-tight text-blue-600">
              {overall}%
            </div>
            <div className="mt-1 text-[10.5px] whitespace-nowrap text-slate-400">
              overall written
            </div>
          </div>
        </div>
      </div>

      {/* ── Welcome — the agents' walkthrough of the plan ────────────────── */}
      <section className="mt-8 rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-7">
        <div className="flex flex-wrap items-start gap-5">
          <AgentBuddy size={56} mood="happy" seed={7} />
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-bold tracking-tight text-slate-900">
              Welcome to your plan — we already started writing
            </h2>
            <p className="mt-1.5 max-w-[640px] text-[13.5px] leading-relaxed text-slate-500">
              We read every Förderrichtlinie and draft all {c.total} applications for{" "}
              {plan.title.toLowerCase()} in parallel. Here is how the work flows:
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {WALKTHROUGH.map((w) => (
                <div
                  key={w.n}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold tracking-[0.08em] text-blue-600">
                      {w.n}
                    </span>
                    <span className="text-[13.5px] font-bold text-slate-900">{w.title}</span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-snug text-slate-500">{w.text}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <OriginButton
                variant="primary"
                onClick={() => goAgents()}
                className="rounded-xl px-5 py-2.5 font-bold"
              >
                Open the agents
                <IcAltArrowRight
                  size={14}
                  className="opacity-80 transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </OriginButton>
              <OriginButton
                variant="outline"
                onClick={() => router.push("/activity")}
                className="rounded-xl px-5 py-2.5 font-semibold"
              >
                See all activity
              </OriginButton>
              <span className="ml-auto hidden items-center gap-1.5 text-[12px] font-medium text-slate-400 lg:flex">
                <IcCheckCircle size={13} className="text-emerald-500" />
                Every draft is reviewed by a grant expert before submission.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── The overview grid ────────────────────────────────────────────── */}
      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Main column */}
        <div className="stagger flex min-w-0 flex-col gap-6">
          {/* What your plan comprises */}
          <Panel
            title="What your plan comprises"
            hint={
              <>
                {formatEur(plan.covered)} of {formatEur(TOTAL_BUDGET)}
              </>
            }
          >
            <ul className="mt-2">
              {plan.funders.map((f) => {
                const apps = agents.filter((a) => a.funder === f.name);
                const avg = apps.length
                  ? Math.round(apps.reduce((s, a) => s + a.progress, 0) / apps.length)
                  : 0;
                return (
                  <li
                    key={f.name + f.program}
                    className="-mx-1.5 flex items-center gap-3 rounded-xl px-1.5 py-3 transition-colors duration-200 hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[12px] font-bold text-slate-500">
                      {initialsOf(f.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="truncate text-[15px] font-semibold text-slate-900">
                          {f.name}
                        </span>
                        {f.anchor && (
                          <span className="inline-flex items-center rounded-full bg-cyan-100/70 px-2 py-0.5 text-[11.5px] font-bold text-teal-700">
                            Anchor
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[13.5px] text-slate-400">{f.program}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-[15px] font-bold tabular-nums text-slate-900">
                        {formatEur(f.amount)}
                      </div>
                      {apps.length > 0 ? (
                        <div className="mt-1 flex items-center justify-end gap-2">
                          <span className="text-[11px] font-semibold whitespace-nowrap text-slate-500">
                            {apps.length} app{apps.length === 1 ? "" : "s"} · {avg}%
                          </span>
                          <span className="hidden h-1.5 w-14 overflow-hidden rounded-full bg-slate-100 sm:block">
                            <span
                              className={`block h-full rounded-full transition-[width] duration-1000 ease-out ${meta.bar}`}
                              style={{ width: `${avg}%` }}
                            />
                          </span>
                        </div>
                      ) : (
                        <div className="mt-1 text-[11px] text-slate-300">queued</div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 border-t border-slate-100 pt-3.5 text-[12.5px] text-slate-500">
              All {c.total} applications across {fundersInPlay} funders are being drafted in
              parallel — the plan's funders lead the strategy.
            </p>
          </Panel>

          {/* Plan activity */}
          <Panel
            title="Plan activity"
            hint={
              <button
                onClick={() => router.push("/activity")}
                className="group flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-bold text-blue-600 transition-colors duration-300 hover:bg-blue-50"
              >
                See all
                <IcAltArrowRight
                  size={12}
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </button>
            }
          >
            {feed.length === 0 ? (
              <p className="mt-4 text-[13.5px] text-slate-500">
                The first steps will land here any second — the agents are reading the funder
                guidelines.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {feed.slice(0, 4).map((e) => (
                  <li
                    key={e.id}
                    onClick={() => openEvent(e)}
                    className="group -mx-2 flex cursor-pointer items-start gap-3 rounded-2xl px-2 py-3 transition-colors duration-200 first:pt-2 hover:bg-slate-50"
                  >
                    <span
                      className={`feed-pop flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${feedChipCls(e.kind)}`}
                    >
                      <FeedIcon e={e} size={16} />
                    </span>
                    <p className="min-w-0 flex-1 pt-1 text-[13px] leading-snug text-slate-600">
                      {feedMessage(e)}
                    </p>
                    <span
                      className="shrink-0 pt-1.5 text-[10.5px] tabular-nums text-slate-300"
                      title={new Date(e.at).toLocaleString("en-GB")}
                    >
                      {fmtTime(e.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Rail */}
        <div className="stagger flex flex-col gap-6">
          {/* How close to done */}
          <Panel title="How close to done">
            <div className="mt-3 flex items-end justify-between gap-4">
              <div className="text-[34px] leading-none font-bold tracking-tight text-blue-600">
                {overall}%
              </div>
              <div className="pb-1 text-right text-[12px] leading-snug text-slate-500">
                <span className="font-bold text-slate-900">{c.complete}</span> of{" "}
                <span className="font-bold text-slate-900">{c.total}</span> applications
                <br />
                ready for sign-off
              </div>
            </div>
            <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-[width] duration-1000 ease-out ${meta.bar}`}
                style={{ width: `${overall}%` }}
              />
            </div>
            <div className="mt-5">
              <div className="text-[11px] font-semibold text-slate-400">
                Agents by drafting step
              </div>
              <div className="mt-2 flex gap-1.5" aria-label="Agents per work step">
                {stepCounts.map((n, i) => (
                  <span
                    key={i}
                    title={`${n} agent${n === 1 ? "" : "s"} in step ${i + 1} · ${WORK_STEPS[i].name}`}
                    className={`flex h-7 min-w-7 flex-1 items-center justify-center rounded-lg text-[11.5px] font-bold tabular-nums transition-colors duration-500 ${
                      n > 0 ? "bg-blue-50 text-blue-700" : "bg-slate-50 text-slate-300"
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-300">
                <span>Step 1</span>
                <span>Step {WORK_STEPS.length}</span>
              </div>
            </div>
          </Panel>

          {/* Timeline — what to expect */}
          <Panel title="What to expect">
            <ul className="mt-2 space-y-0.5">
              <TimelineRow
                tone="bg-blue-500"
                title="Now · Agents drafting"
                sub={`${c.drafting} application${c.drafting === 1 ? "" : "s"} being written right now`}
                onClick={() => goAgents()}
              />
              <TimelineRow
                tone={waiting.length + pendingDocs.length > 0 ? "bg-amber-400" : "bg-slate-200"}
                title="Next · Your inputs"
                sub={`${waiting.length} question${waiting.length === 1 ? "" : "s"} · ${pendingDocs.length} document${pendingDocs.length === 1 ? "" : "s"} to confirm`}
                chip={waiting.length + pendingDocs.length > 0 ? `${waiting.length + pendingDocs.length} open` : "clear"}
                chipCls={
                  waiting.length + pendingDocs.length > 0
                    ? "bg-amber-100 text-amber-700"
                    : "bg-emerald-100/80 text-emerald-700"
                }
                onClick={() => goAgents(waiting.length > 0 ? "needs" : "all")}
              />
              <TimelineRow
                tone="bg-teal-400"
                title="Then · Expert review"
                sub="A grant expert reviews every draft before submission"
              />
              <TimelineRow
                tone="bg-slate-300"
                title="Submission"
                sub={
                  nextClose !== null
                    ? `First portal closes ${fmtDateMini(deadlineDate(nextClose))}`
                    : "All applications submitted"
                }
                chip={
                  nextClose !== null
                    ? deadlineInfo(nextClose).chip
                    : undefined
                }
                chipCls={nextClose !== null ? deadlineInfo(nextClose).chipCls : undefined}
              />
            </ul>
          </Panel>

          {/* Things that can block */}
          <Panel title="Things that can block">
            <ul className="mt-2 space-y-0.5">
              <BlockerRow
                icon={IcQuestion}
                iconCls="text-amber-600"
                tileCls="bg-amber-50"
                label="Questions for you"
                count={c.needs}
                onClick={() => goAgents("needs")}
              />
              <BlockerRow
                icon={IcDangerTriangle}
                iconCls="text-rose-500"
                tileCls="bg-rose-50"
                label="Portal rejections"
                count={c.blocked}
                onClick={() => goAgents("blocked")}
              />
              <BlockerRow
                icon={IcDocumentText}
                iconCls="text-slate-500"
                tileCls="bg-slate-100"
                label="Unverified documents"
                count={pendingDocs.length}
                onClick={() => goAgents("all")}
              />
            </ul>
          </Panel>

          {/* Agent tips */}
          <Panel title="Agent tips">
            <ul className="mt-3 space-y-2.5">
              {TIPS.map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <IcCheckCircle size={14} className="mt-0.5 shrink-0 text-blue-500" />
                  <span className="text-[12.5px] leading-snug text-slate-600">{t}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
