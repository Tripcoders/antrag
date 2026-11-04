"use client";

import { useEffect, useRef, useState } from "react";
import {
  IcCheck,
  IcDangerTriangle,
  IcPauseCircle,
  IcQuestion,
  IcRestart,
  IcSend,
  IcAltArrowRight,
} from "@/components/icons/solar";
import { useGrant, type Agent } from "@/lib/sim-store";
import { QUESTIONS, PORTAL_ERROR, WORK_STEPS } from "@/lib/grant-data";
import { confirmAnswer, confirmRetry } from "@/lib/resolve";
import { stateDot, moodOf } from "./agent-card";
import { AgentBuddy } from "./agent-buddy";

const heldFor = (ts?: number) => {
  if (!ts) return "held now";
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  return m < 1 ? "held just now" : `held ${m} min`;
};

interface Released {
  key: number;
  funder: string;
  what: string;
}

/*
 * QuarantineBoard — the Blocked tab. Everything the agents have paused
 * lands here, in one place: why it is held, what has to happen for it to
 * be released, and the action itself inline. Released items visibly move
 * on to the next stage — drafting — and every release also lands in the
 * unblock log, so the whole flow stays traceable.
 */
export function QuarantineBoard({ onOpenAgent }: { onOpenAgent: (id: number) => void }) {
  const { agents } = useGrant();
  const [released, setReleased] = useState<Released[]>([]);

  const paused = agents
    .filter((a) => a.state === "needs" || a.state === "blocked")
    .sort((x, y) => (x.state === y.state ? (x.pausedAt ?? 0) - (y.pausedAt ?? 0) : x.state === "needs" ? -1 : 1));

  const markReleased = (funder: string, what: string) => {
    const key = Date.now() + Math.random();
    setReleased((r) => [...r, { key, funder, what }]);
    window.setTimeout(() => setReleased((r) => r.filter((x) => x.key !== key)), 4400);
  };

  return (
    <section aria-label="Quarantine" className="stagger rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Header — what this board is, and the flow it drives */}
      <div className="border-b border-slate-100 p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-slate-900">
            Quarantine
            <span
              className={`flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-sm font-bold tabular-nums transition-colors duration-500 ${
                paused.length > 0 ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-500"
              }`}
            >
              {paused.length}
            </span>
          </h2>
          <span className="hidden items-center gap-1.5 text-xs text-slate-400 sm:flex">
            Agents pause here — nothing proceeds without you
          </span>
        </div>

        {/* The flow, spelled out once: blocked → your call → released → drafting */}
        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11.5px] font-semibold">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-rose-600">
            <IcPauseCircle size={13} /> Blocked
          </span>
          <IcAltArrowRight size={12} className="text-slate-300" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
            <IcQuestion size={13} /> You answer or retry
          </span>
          <IcAltArrowRight size={12} className="text-slate-300" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
            <IcCheck size={13} /> Released
          </span>
          <IcAltArrowRight size={12} className="text-slate-300" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-blue-700">
            Drafting again
          </span>
        </div>
      </div>

      {/* Just-released strip — the visible hand-off to the next stage */}
      {released.length > 0 && (
        <ul className="border-b border-slate-100 px-6 py-3">
          {released.map((r) => (
            <li key={r.key} className="release-row flex items-center gap-2.5 py-1.5 text-[13px]">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <IcCheck size={13} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-bold text-slate-900">{r.funder}</span>{" "}
                <span className="text-slate-500">
                  released from quarantine — {r.what} is drafting again
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* The held queue */}
      {paused.length === 0 ? (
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
        <ul className="divide-y divide-slate-100">
          {paused.map((a) => (
            <QuarantineRow key={a.id} a={a} onOpenAgent={onOpenAgent} onReleased={markReleased} />
          ))}
        </ul>
      )}
    </section>
  );
}

function QuarantineRow({
  a,
  onOpenAgent,
  onReleased,
}: {
  a: Agent;
  onOpenAgent: (id: number) => void;
  onReleased: (funder: string, what: string) => void;
}) {
  const hot = useGrant((s) => s.highlightAgentId) === a.id;
  const rowRef = useRef<HTMLLIElement>(null);
  const [choice, setChoice] = useState<string | null>(null);
  const [freeText, setFreeText] = useState("");
  const [busy, setBusy] = useState(false);

  // A quarantine notification landed here: glide the row into view, then pulse.
  useEffect(() => {
    if (hot) rowRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [hot]);

  const q = a.question !== undefined ? QUESTIONS[a.question] : null;
  const needs = a.state === "needs";
  const canSubmit = needs && (choice !== null || freeText.trim().length > 0);
  const stepName = WORK_STEPS[a.step - 1]?.name ?? "drafting";

  const release = async () => {
    if (busy) return;
    setBusy(true);
    const ok = needs
      ? await confirmAnswer(a, choice ?? freeText.trim())
      : await confirmRetry(a);
    setBusy(false);
    if (ok) onReleased(a.funder, needs ? (choice ?? freeText.trim()) : "attachment retried");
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
          {/* Identity + held stamp */}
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
            <span className="text-[10.5px] whitespace-nowrap tabular-nums text-slate-400">
              {heldFor(a.pausedAt)}
            </span>
          </div>

          {/* WHY it is blocked */}
          <div
            className={`mt-3 rounded-xl px-3.5 py-3 ${
              needs ? "bg-amber-50/70" : "bg-rose-50/80"
            }`}
          >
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
            <p className="mt-1.5 text-[11.5px] text-slate-500">
              Held at step {a.step} of {WORK_STEPS.length} · {stepName}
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
                className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-bold transition-all duration-300 sm:w-auto sm:pr-5 sm:pl-5 ${
                  canSubmit && !busy
                    ? "cursor-pointer bg-blue-600 text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)] hover:bg-blue-700"
                    : canSubmit && busy
                      ? "cursor-wait bg-blue-400 text-white"
                      : "cursor-not-allowed bg-slate-100 text-slate-400"
                }`}
              >
                <IcSend size={14} className={busy ? "animate-pulse" : ""} />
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
                className={`mt-2.5 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-bold text-white transition-all duration-300 sm:w-auto sm:pr-5 sm:pl-5 ${
                  busy
                    ? "cursor-wait bg-blue-400 shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)]"
                    : "cursor-pointer bg-blue-600 shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)] hover:bg-blue-700"
                }`}
              >
                <IcRestart size={14} className={busy ? "animate-pulse" : ""} />
                {busy ? "Confirming…" : "Retry as PDF/A & release"}
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
