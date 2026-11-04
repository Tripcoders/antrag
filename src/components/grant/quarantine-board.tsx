"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  IcCheck,
  IcClock,
  IcDangerTriangle,
  IcPauseCircle,
  IcQuestion,
  IcRestart,
  IcSend,
} from "@/components/icons/solar";
import { useGrant, type Agent, type UnblockEntry } from "@/lib/sim-store";
import { QUESTIONS, PORTAL_ERROR, WORK_STEPS } from "@/lib/grant-data";
import { deadlineInfo, fmtStamp, fmtTime } from "@/lib/time";
import { confirmAnswer, confirmRetry } from "@/lib/resolve";
import { stateDot, moodOf } from "./agent-card";
import { AgentBuddy } from "./agent-buddy";
import { Spinner } from "./spinner";

/*
 * QuarantineBoard — the Blocked tab.
 *
 * One place for everything that is held: why it is blocked, what has to
 * happen for it to be released, and the action itself inline. Released
 * work moves visibly on to the next stage (drafting) and is kept in the
 * "Released today" trace below. The tab pills above are the only
 * navigation — this board adds none of its own.
 */
export function QuarantineBoard({ onOpenAgent }: { onOpenAgent: (id: number) => void }) {
  const { agents, unblocks } = useGrant();

  const held = agents
    .filter((a) => a.state === "needs" || a.state === "blocked")
    .sort((x, y) => (x.pausedAt ?? 0) - (y.pausedAt ?? 0));
  const asking = held.filter((a) => a.state === "needs");
  const retrying = held.filter((a) => a.state === "blocked");

  // Everything released today, newest first — straight from the traceable log.
  const releasedToday = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return unblocks.filter((u) => new Date(u.at).getTime() >= start.getTime());
  }, [unblocks]);

  const empty = held.length === 0;

  return (
    <section
      aria-label="Quarantine"
      className="stagger rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      {/* One quiet line of context — the tab above carries the navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
        <p className="flex items-center gap-2 text-[13px] font-semibold text-slate-700">
          <IcPauseCircle size={14} className="text-rose-500" />
          Agents pause here — nothing proceeds without you
        </p>
        <span className="text-xs text-slate-400">
          {empty
            ? "Nothing held right now"
            : `${asking.length} waiting on an answer · ${retrying.length} on a retry`}
        </span>
      </div>

      {empty && releasedToday.length === 0 ? (
        <div className="flex flex-col items-center gap-4 p-12 text-center">
          <AgentBuddy size={64} mood="happy" seed={7} />
          <div>
            <p className="text-sm font-bold text-slate-700">Nothing in quarantine</p>
            <p className="mt-1 text-[13px] text-slate-500">
              Every agent is drafting or done. When one pauses — a question or a portal
              error — it shows up here with the reason and the fix.
            </p>
          </div>
        </div>
      ) : (
        <>
          {asking.length > 0 && (
            <BoardSection label="Waiting on your answer" count={asking.length}>
              {asking.map((a) => (
                <QuarantineRow key={a.id} a={a} onOpenAgent={onOpenAgent} />
              ))}
            </BoardSection>
          )}

          {retrying.length > 0 && (
            <BoardSection label="Waiting on a retry" count={retrying.length}>
              {retrying.map((a) => (
                <QuarantineRow key={a.id} a={a} onOpenAgent={onOpenAgent} />
              ))}
            </BoardSection>
          )}

          {empty && (
            <p className="border-b border-slate-100 px-6 py-4 text-[13px] text-slate-500">
              Nothing is waiting — every paused agent has been released back to drafting.
            </p>
          )}

          {releasedToday.length > 0 && (
            <div>
              <SectionHead label="Released today" count={releasedToday.length} tone="emerald" />
              <ul className="px-6 pb-5">
                {releasedToday.map((u: UnblockEntry) => (
                  <li
                    key={u.id}
                    className="animate-feed-in flex items-start gap-2.5 py-2 text-[13px]"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <IcCheck size={13} />
                    </span>
                    <span
                      className={`mt-0.5 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        u.by === "you" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {u.by === "you" ? "You" : "Auto"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="font-bold text-slate-900">{u.funder}</span>{" "}
                      <span className="text-slate-500">
                        {u.what} → <span className="font-medium text-slate-600">{u.unblocked}</span>{" "}
                        is drafting again
                      </span>
                    </span>
                    <span className="shrink-0 pt-0.5 text-[10.5px] tabular-nums text-slate-300">
                      {fmtTime(u.at)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function SectionHead({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: "amber" | "rose" | "emerald";
}) {
  const chip =
    tone === "amber"
      ? "bg-amber-100 text-amber-800"
      : tone === "rose"
        ? "bg-rose-100 text-rose-700"
        : "bg-emerald-100 text-emerald-700";
  return (
    <div className="flex items-center gap-2.5 px-6 pt-6 pb-3">
      <span className="text-[11px] font-bold tracking-[0.08em] whitespace-nowrap text-slate-400 uppercase">
        {label}
      </span>
      <span
        className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${chip}`}
      >
        {count}
      </span>
      <span className="h-px flex-1 bg-slate-100" />
    </div>
  );
}

function BoardSection({
  label,
  count,
  children,
}: {
  label: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-100 last:border-b-0">
      <SectionHead
        label={label}
        count={count}
        tone={label.includes("answer") ? "amber" : "rose"}
      />
      <ul className="divide-y divide-slate-100">{children}</ul>
    </div>
  );
}

function QuarantineRow({ a, onOpenAgent }: { a: Agent; onOpenAgent: (id: number) => void }) {
  const hot = useGrant((s) => s.highlightAgentId) === a.id;
  const rowRef = useRef<HTMLLIElement>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [freeText, setFreeText] = useState("");
  const [busy, setBusy] = useState(false);

  // A release link landed here: glide the row into view, then pulse.
  useEffect(() => {
    if (hot) rowRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [hot]);

  const q = a.question !== undefined ? QUESTIONS[a.question] : null;
  const needs = a.state === "needs";
  const canSubmit = needs && (choice !== null || freeText.trim().length > 0);
  const stepName = WORK_STEPS[a.step - 1]?.name ?? "drafting";
  const dl = deadlineInfo(a.closesIn);

  const release = async () => {
    if (busy) return;
    setBusy(true);
    if (needs) await confirmAnswer(a, choice ?? freeText.trim());
    else await confirmRetry(a);
    setBusy(false);
  };

  return (
    <li
      ref={rowRef}
      className={`p-5 transition-colors duration-300 sm:p-6 ${hot ? "agent-pulse-row" : ""}`}
    >
      <div className="flex items-start gap-3.5">
        {/* Who is held */}
        <button
          onClick={() => onOpenAgent(a.id)}
          className="relative shrink-0 cursor-pointer"
          aria-label={`Open ${a.funder}`}
        >
          <AgentBuddy size={42} mood={moodOf(a)} seed={a.id} float={false} />
          <span
            className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-white ${stateDot[a.state]}`}
          />
        </button>

        <div className="min-w-0 flex-1">
          {/* Identity + when it was blocked */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="text-[15px] font-bold text-slate-900">{a.funder}</span>
            <span className="text-[13px] text-slate-400">{a.program}</span>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${
                needs ? "border-amber-300 bg-white text-amber-700" : "border-rose-300 bg-white text-rose-600"
              }`}
            >
              {needs ? <IcQuestion size={11} /> : <IcDangerTriangle size={11} />}
              {needs ? "Waiting on your answer" : "Waiting on a retry"}
            </span>
            <span className="flex items-center gap-1 text-[10.5px] whitespace-nowrap tabular-nums text-slate-400">
              <IcClock size={11} className="shrink-0" />
              blocked {a.pausedAt ? fmtStamp(a.pausedAt) : "just now"}
            </span>
          </div>

          {/* WHY it is blocked */}
          <div className={`mt-3 rounded-xl px-3.5 py-3 ${needs ? "bg-amber-50/70" : "bg-rose-50/80"}`}>
            <div
              className={`flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.06em] uppercase ${
                needs ? "text-amber-700" : "text-rose-600"
              }`}
            >
              <IcPauseCircle size={12} />
              Why it is blocked
            </div>
            <p className={`mt-1.5 text-[13px] leading-relaxed ${needs ? "text-slate-700" : "text-rose-900/80"}`}>
              {needs ? q!.text : PORTAL_ERROR}
            </p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-slate-500">
              <span>
                Held at step {a.step} of {WORK_STEPS.length} · {stepName}
              </span>
              <span className="text-slate-300">·</span>
              <IcClock size={11} className="shrink-0" />
              <span>
                closes {fmtTime(dl.date)} {dl.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${dl.chipCls}`}
              >
                {dl.chip}
              </span>
            </p>
          </div>

          {/* WHAT to do — and the action itself, inline */}
          {needs && q ? (
            <div className="mt-3">
              <p className="text-[11.5px] font-semibold text-slate-500">
                To unblock: pick an answer or write your own — the agent resumes the moment you
                confirm.
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {q.suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setChoice(s);
                      setFreeText("");
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      choice === s
                        ? "border-amber-500 bg-amber-500 text-white shadow-[0_4px_12px_-4px_rgba(245,158,11,0.5)]"
                        : "border-amber-200 bg-white text-slate-700 hover:border-amber-400"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <textarea
                value={freeText}
                onChange={(e) => {
                  setFreeText(e.target.value);
                  setChoice(null);
                }}
                placeholder="Or write your own answer"
                rows={2}
                className="mt-2.5 w-full resize-none rounded-lg border border-slate-200 bg-white p-2.5 text-[13px] text-slate-800 transition-colors duration-300 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <button
                onClick={release}
                disabled={!canSubmit || busy}
                className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-bold transition-all duration-300 sm:w-auto sm:px-5 ${
                  canSubmit && !busy
                    ? "cursor-pointer bg-blue-600 text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)] hover:bg-blue-700"
                    : canSubmit && busy
                      ? "cursor-wait bg-blue-400 text-white"
                      : "cursor-not-allowed bg-slate-100 text-slate-400"
                }`}
              >
                {busy ? (
                  <Spinner size={14} />
                ) : (
                  <IcSend size={14} />
                )}
                {busy ? "Confirming…" : "Release agent to drafting"}
              </button>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-[11.5px] font-semibold text-slate-500">
                To unblock: retry the upload as PDF/A — the agent resumes the moment it lands.
              </p>
              <button
                onClick={release}
                disabled={busy}
                className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-bold text-white transition-all duration-300 sm:w-auto sm:px-5 ${
                  busy
                    ? "cursor-wait bg-blue-400 shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)]"
                    : "cursor-pointer bg-blue-600 shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)] hover:bg-blue-700"
                }`}
              >
                {busy ? (
                  <Spinner size={14} />
                ) : (
                  <IcRestart size={14} />
                )}
                {busy ? "Confirming…" : "Retry as PDF/A & release"}
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
