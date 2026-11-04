"use client";

import { useRouter } from "next/navigation";
import { OriginButton } from "@/components/ui/origin-button";
import {
  IcAltArrowRight,
  IcRocket,
  IcAltArrowDown,
} from "@/components/icons/solar";
import { useGrant, countsOf, type FeedEvent, type Agent } from "@/lib/sim-store";
import { WORK_STEPS } from "@/lib/grant-data";
import { fmtTime } from "@/lib/time";
import { AgentBuddy } from "./agent-buddy";
import { FeedIcon, feedChipCls, feedMessage } from "./feed-shared";

/**
 * Agent activity — the overview behind "See all".
 *
 * Everything the agents have done since launch, newest first, in one
 * trackable timeline. Every line deep-links to its actionable: clicking an
 * event opens the agents view with that exact agent's drawer on screen, so
 * you can always trace what happened and act on it right there.
 */

function openActionable(e: FeedEvent) {
  const s = useGrant.getState();
  const agent = e.agentId ? s.agents.find((a) => a.id === e.agentId) : undefined;
  s.setView("agents");
  if (agent) s.openAgent(agent.id);
}

function openAgentById(id: number) {
  const s = useGrant.getState();
  s.setView("agents");
  s.openAgent(id);
}

function MonitorChip({
  value,
  label,
  cls,
}: {
  value: number;
  label: string;
  cls: string;
}) {
  return (
    <div className="flex items-baseline gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <span className={`text-[22px] leading-none font-bold tabular-nums ${cls}`}>{value}</span>
      <span className="text-[11.5px] leading-tight font-semibold text-slate-500">{label}</span>
    </div>
  );
}

function TimelineRow({ e }: { e: FeedEvent }) {
  const router = useRouter();
  const agent = useGrant((s) => (e.agentId ? s.agents.find((a) => a.id === e.agentId) : undefined));

  return (
    <li
      onClick={() => {
        openActionable(e);
        router.push("/");
      }}
      className="group -mx-2 flex cursor-pointer items-start gap-3 rounded-2xl px-2 py-3 transition-colors duration-200 hover:bg-slate-50"
    >
      <span
        className={`feed-pop flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${feedChipCls(e.kind)}`}
      >
        <FeedIcon e={e} size={17} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] leading-snug text-slate-600">{feedMessage(e)}</p>
        <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-slate-400">
          <span className="tabular-nums">{fmtTime(e.at)}</span>
          {agent && (
            <>
              <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
              <span>
                {agent.funder} · {agent.program}
              </span>
            </>
          )}
        </div>
      </div>
      <span className="mt-1 flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-500 transition-all duration-300 group-hover:border-blue-200 group-hover:text-blue-600">
        View
        <IcAltArrowRight size={12} className="transition-transform duration-300 group-hover:translate-x-0.5" />
      </span>
    </li>
  );
}

function WaitingRow({ a }: { a: Agent }) {
  const router = useRouter();
  const label = a.state === "needs" ? "Needs answer" : "Error · Retry";
  const cls =
    a.state === "needs"
      ? "border-amber-300 bg-amber-50 text-amber-700"
      : "border-rose-300 bg-rose-50 text-rose-600";

  return (
    <li
      onClick={() => {
        openAgentById(a.id);
        router.push("/");
      }}
      className="group -mx-2 flex cursor-pointer items-center gap-3 rounded-2xl px-2 py-2.5 transition-colors duration-200 hover:bg-slate-50"
    >
      <div className="relative shrink-0">
        <AgentBuddy size={34} float={false} seed={a.id} />
        <span
          className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
            a.state === "needs" ? "bg-amber-500" : "bg-rose-500"
          }`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-bold text-slate-900">{a.funder}</div>
        <div className="truncate text-[11.5px] text-slate-500">
          {WORK_STEPS[a.step - 1]?.name ?? "working"}
        </div>
      </div>
      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${cls}`}>
        {label}
      </span>
      <IcAltArrowRight
        size={14}
        className="shrink-0 text-slate-300 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-blue-500"
      />
    </li>
  );
}

export function ActivityView() {
  const router = useRouter();
  const { feed, agents, unblocks, launched } = useGrant();
  const c = countsOf(agents);
  const waiting = agents.filter((a) => a.state === "needs" || a.state === "blocked");

  return (
    <div className="stagger mx-auto max-w-[1280px] px-5 py-8 sm:px-8">
      {/* Heading */}
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <button
            onClick={() => router.push("/")}
            className="group flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors duration-300 hover:border-slate-300 hover:text-slate-900"
          >
            <IcAltArrowRight size={13} className="rotate-180 transition-transform duration-300 group-hover:-translate-x-0.5" />
            Back to workspace
          </button>
          <h1 className="mt-5 text-[30px] leading-tight font-bold tracking-tight text-slate-900 sm:text-[36px]">
            Agent activity
          </h1>
          <p className="mt-2.5 max-w-[560px] text-[14.5px] leading-relaxed text-slate-500">
            Everything the agents have done since launch, newest first. Click any line to jump
            straight to the work it came from.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <MonitorChip value={feed.length} label="events logged" cls="text-slate-900" />
          <MonitorChip value={waiting.length} label="waiting on you" cls={waiting.length ? "text-amber-600" : "text-slate-900"} />
          <MonitorChip value={c.drafting} label="drafting now" cls="text-blue-600" />
          <MonitorChip value={c.complete} label="complete" cls="text-emerald-600" />
        </div>
      </div>

      {!launched ? (
        /* Nothing is running yet — send them home to launch. */
        <div className="mt-8 flex flex-col items-center rounded-[24px] border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
          <AgentBuddy size={64} mood="working" seed={3} />
          <h2 className="mt-5 text-[17px] font-bold text-slate-900">
            No agent activity yet
          </h2>
          <p className="mt-1.5 max-w-[380px] text-[13.5px] leading-relaxed text-slate-500">
            Launch the agents from the strategy page and every step they take will be traced
            here — deep-linked to the exact application it happened on.
          </p>
          <OriginButton
            variant="primary"
            onClick={() => router.push("/")}
            className="mt-6 rounded-xl px-6 py-2.5 font-bold"
          >
            <IcRocket size={15} />
            Go to strategy
          </OriginButton>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* The full timeline */}
          <section className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-900">Everything the agents did</h2>
              <span className="text-[11px] font-semibold text-slate-400">
                {feed.length} event{feed.length === 1 ? "" : "s"} · live
              </span>
            </div>
            {feed.length === 0 ? (
              <p className="mt-6 text-[13.5px] text-slate-500">
                The agents are just getting started — the first steps will land here any second.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {feed.map((e) => (
                  <TimelineRow key={e.id} e={e} />
                ))}
              </ul>
            )}
          </section>

          {/* Monitoring rail */}
          <div className="stagger flex flex-col gap-6">
            <section className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900">Waiting on you</h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    waiting.length ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {waiting.length}
                </span>
              </div>
              {waiting.length === 0 ? (
                <p className="mt-3 text-[12.5px] leading-relaxed text-slate-500">
                  Nothing needs you right now — every agent is drafting on its own.
                </p>
              ) : (
                <ul className="mt-3 space-y-1">
                  {waiting.map((a) => (
                    <WaitingRow key={a.id} a={a} />
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-slate-900">Unblock log</h2>
                <span className="text-[11px] font-semibold text-slate-400">
                  {unblocks.length} decision{unblocks.length === 1 ? "" : "s"}
                </span>
              </div>
              {unblocks.length === 0 ? (
                <p className="mt-3 text-[12.5px] leading-relaxed text-slate-500">
                  Every unblock — yours or the autopilot's — will be traced here, deep-linked to
                  the agent it freed.
                </p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {unblocks.slice(0, 8).map((u) => (
                    <li
                      key={u.id}
                      onClick={() => u.agentId && (openAgentById(u.agentId), router.push("/"))}
                      className={`-mx-2 rounded-2xl px-2 py-1.5 ${
                        u.agentId ? "cursor-pointer transition-colors duration-200 hover:bg-slate-50" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            u.by === "you" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {u.by === "you" ? "You" : "Auto"}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-slate-800">
                          {u.funder}
                        </span>
                        <span className="shrink-0 text-[10.5px] tabular-nums text-slate-400">
                          {fmtTime(u.at)}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] leading-snug text-slate-500">
                        {u.what} → <span className="font-medium text-slate-700">{u.unblocked}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {/* The footer whisper — where the deep links lead */}
      {launched && (
        <p className="mt-10 flex items-center justify-center gap-2 text-sm text-slate-500">
          <IcAltArrowDown size={14} className="text-blue-500" />
          Every line above opens the exact agent and the actionable it refers to.
        </p>
      )}
    </div>
  );
}
