"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
import { OriginButton } from "@/components/ui/origin-button";

/*
 * QuarantineBoard — the Blocked tab.
 *
 * One place for everything that is held: why it is blocked, what has to
 * happen for it to be released, and the action itself inline. When a task
 * is released it does not just vanish: its row folds shut (height easing
 * to zero), the rows below slide up to take its place, and only then does
 * the snackbar report the retry. The tab pills above are the only
 * navigation — this board adds none of its own.
 */

/** A released row, frozen at its last live state while it plays its closing animation. */
interface ExitEntry {
  key: string;
  agent: Agent;
}

export function QuarantineBoard({ onOpenAgent }: { onOpenAgent: (id: number) => void }) {
  const { agents, unblocks } = useGrant();

  const held = useMemo(
    () =>
      agents
        .filter((a) => a.state === "needs" || a.state === "blocked")
        .sort((x, y) => (x.pausedAt ?? 0) - (y.pausedAt ?? 0)),
    [agents]
  );

  // Rows that were just released stay on the board for one closing beat.
  // useLayoutEffect keeps the snapshot in the very same commit as the
  // removal, so the row never visibly blinks out of existence.
  const [exiting, setExiting] = useState<ExitEntry[]>([]);
  const prevHeldRef = useRef<Agent[]>([]);
  const exitSeqRef = useRef(0);

  useLayoutEffect(() => {
    const prev = prevHeldRef.current;
    prevHeldRef.current = held;
    const gone = prev.filter((p) => !held.some((h) => h.id === p.id));
    if (gone.length > 0) {
      setExiting((list) => [
        ...list,
        ...gone.map((g) => ({ key: `x${++exitSeqRef.current}-${g.id}`, agent: g })),
      ]);
    }
  }, [held]);

  const dropExited = useCallback((key: string) => {
    setExiting((list) => list.filter((e) => e.key !== key));
  }, []);

  // Each section renders its live rows and its still-closing copies in
  // one stable order — everything below the closing row glides upward
  // as its height folds to zero.
  const sectionItems = useCallback(
    (state: "needs" | "blocked") =>
      [
        ...held
          .filter((a) => a.state === state)
          .map((a) => ({ key: `live-${a.id}`, agent: a, exit: null as ExitEntry | null })),
        ...exiting
          .filter((e) => e.agent.state === state)
          .map((e) => ({ key: `exit-${e.key}`, agent: e.agent, exit: e as ExitEntry | null })),
      ].sort((x, y) => (x.agent.pausedAt ?? 0) - (y.agent.pausedAt ?? 0)),
    [held, exiting]
  );

  const askingItems = sectionItems("needs");
  const retryingItems = sectionItems("blocked");

  // Everything released today, newest first — straight from the traceable log.
  const releasedToday = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return unblocks.filter((u) => new Date(u.at).getTime() >= start.getTime());
  }, [unblocks]);

  const settling = exiting.length > 0;
  const empty = held.length === 0 && !settling;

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
            : `${askingItems.length} waiting on an answer · ${retryingItems.length} on a retry`}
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
          {askingItems.length > 0 && (
            <BoardSection label="Waiting on your answer" count={askingItems.length}>
              {askingItems.map((item) =>
                item.exit ? (
                  <ClosingRow key={item.key} entry={item.exit} onDone={dropExited} />
                ) : (
                  <QuarantineRow key={item.key} a={item.agent} onOpenAgent={onOpenAgent} />
                )
              )}
            </BoardSection>
          )}

          {retryingItems.length > 0 && (
            <BoardSection label="Waiting on a retry" count={retryingItems.length}>
              {retryingItems.map((item) =>
                item.exit ? (
                  <ClosingRow key={item.key} entry={item.exit} onDone={dropExited} />
                ) : (
                  <QuarantineRow key={item.key} a={item.agent} onOpenAgent={onOpenAgent} />
                )
              )}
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

/* The shared row body — the live row and its frozen closing copy render
   the exact same markup, so the fold reads as the same row closing. */
interface RowBodyProps {
  a: Agent;
  busy: boolean;
  choice: string | null;
  freeText: string;
  onChoice: (s: string | null) => void;
  onFreeText: (s: string) => void;
  onRelease: () => void;
  onOpenAgent?: (id: number) => void;
}

function RowBody({ a, busy, choice, freeText, onChoice, onFreeText, onRelease, onOpenAgent }: RowBodyProps) {
  const q = a.question !== undefined ? QUESTIONS[a.question] : null;
  const needs = a.state === "needs";
  const canSubmit = needs && (choice !== null || freeText.trim().length > 0);
  const stepName = WORK_STEPS[a.step - 1]?.name ?? "drafting";
  const dl = deadlineInfo(a.closesIn);

  return (
    <div className="p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        {/* Who is held */}
        <button
          onClick={onOpenAgent ? () => onOpenAgent(a.id) : undefined}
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
                      onChoice(s);
                      onFreeText("");
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      choice === s
                        ? "border-amber-500 bg-amber-500 text-white"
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
                  onFreeText(e.target.value);
                  onChoice(null);
                }}
                placeholder="Or write your own answer"
                rows={2}
                className="mt-2.5 w-full resize-none rounded-lg border border-slate-200 bg-white p-2.5 text-[13px] text-slate-800 transition-colors duration-300 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <OriginButton
                variant="primary"
                loading={busy}
                disabled={!canSubmit}
                onClick={onRelease}
                className={`mt-2.5 w-full rounded-lg py-2.5 text-[13px] font-bold sm:w-auto sm:px-5 ${
                  canSubmit ? "" : "cursor-not-allowed bg-slate-100 text-slate-400 shadow-none"
                }`}
              >
                {!busy && <IcSend size={14} />}
                {busy ? "Confirming…" : "Release agent to drafting"}
              </OriginButton>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-[11.5px] font-semibold text-slate-500">
                To unblock: retry the upload as PDF/A — the agent resumes the moment it lands.
              </p>
              <OriginButton
                variant="primary"
                loading={busy}
                onClick={onRelease}
                className="mt-2.5 w-full rounded-lg py-2.5 text-[13px] font-bold sm:w-auto sm:px-5"
              >
                {!busy && <IcRestart size={14} />}
                {busy ? "Retrying…" : "Retry as PDF/A & release"}
              </OriginButton>
            </div>
          )}
        </div>
      </div>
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

  const needs = a.state === "needs";

  const release = async () => {
    if (busy) return;
    setBusy(true);
    // A deliberate beat on the spinner — the work reads as happening —
    // then the confirmation lands and the row folds shut.
    await new Promise((r) => window.setTimeout(r, 650));
    if (needs) await confirmAnswer(a, choice ?? freeText.trim());
    else await confirmRetry(a);
    setBusy(false);
  };

  return (
    <li ref={rowRef} className={hot ? "agent-pulse-row" : ""}>
      <RowBody
        a={a}
        busy={busy}
        choice={choice}
        freeText={freeText}
        onChoice={setChoice}
        onFreeText={setFreeText}
        onRelease={release}
        onOpenAgent={onOpenAgent}
      />
    </li>
  );
}

/* The released row's final bow: pinned at full height, then folded shut —
   height and divider easing to zero while the content fades upward. The
   rows below follow the collapsing edge, so the space it held simply
   closes and the list re-stacks itself. */
function ClosingRow({ entry, onDone }: { entry: ExitEntry; onDone: (key: string) => void }) {
  const ref = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Pin the starting height, commit it with a reflow, then fold.
    el.style.height = `${el.offsetHeight}px`;
    void el.offsetHeight;
    el.classList.add("row-closing");
    const t = window.setTimeout(() => onDone(entry.key), 680);
    return () => window.clearTimeout(t);
  }, [entry.key, onDone]);

  return (
    <li ref={ref} aria-hidden className="pointer-events-none overflow-hidden">
      <RowBody
        a={entry.agent}
        busy={false}
        choice={null}
        freeText=""
        onChoice={() => undefined}
        onFreeText={() => undefined}
        onRelease={() => undefined}
      />
    </li>
  );
}
