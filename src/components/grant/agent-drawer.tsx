"use client";

import { useState } from "react";
import { X, Send, MessageSquareQuote, MessageCircle, Check } from "lucide-react";
import { useGrant, Agent } from "@/lib/sim-store";
import { QUESTIONS, PORTAL_ERROR, DONE_TEXT, WORK_STEPS, formatEur } from "@/lib/grant-data";
import { AgentPanelBody, segFill, stateDot } from "./agent-card";

export function AgentDrawer() {
  const { agents, openAgentId, openAgent, docs, resolveDoc, submitAnswer } = useGrant();
  const a = agents.find((x) => x.id === openAgentId);
  const [freeText, setFreeText] = useState("");
  const [choice, setChoice] = useState<string | null>(null);

  if (!a) return null;
  const q = a.question !== undefined ? QUESTIONS[a.question] : null;
  const canSubmit = a.state === "needs" && (choice !== null || freeText.trim().length > 0);

  const close = () => {
    openAgent(null);
    setChoice(null);
    setFreeText("");
  };

  const submit = () => {
    if (!canSubmit) return;
    submitAnswer(a.id, choice ?? freeText.trim());
    close();
  };

  const docIds = ["satzung", "finanzplan"];
  const usedDocs = docIds.map((id) => docs.find((d) => d.id === id)!).filter(Boolean);
  const needYou = usedDocs.filter((d) => d.status !== "verified").length;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${a.funder} application`}>
      <div className="absolute inset-0 bg-slate-900/20" onClick={close} />
      <div className="absolute top-0 right-0 flex h-full w-full max-w-[460px] flex-col bg-white shadow-2xl">
        <div className="flex-1 overflow-y-auto px-7 pt-7 pb-7">
          {/* Header */}
          <div className="flex items-start gap-3.5">
            <div className="relative shrink-0">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[15px] font-bold text-blue-700">
                {a.initials}
              </div>
              <span
                className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white ${stateDot[a.state]}`}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-slate-500">
                APP-{String(a.id).padStart(3, "0")} · {formatEur(a.amount)}
              </div>
              <h2 className="mt-0.5 truncate text-xl font-extrabold tracking-tight text-slate-900">{a.funder}</h2>
              <p className="mt-0.5 text-[13px] text-slate-500">{a.program}</p>
            </div>
            <button
              onClick={close}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:bg-slate-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Agent says */}
          <div className="mt-6 rounded-xl bg-blue-50/80 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                <MessageSquareQuote className="h-4 w-4 text-blue-600" />
                Agent says
              </span>
              <Chip a={a} />
            </div>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-slate-700">
              {a.state === "drafting"
                ? WORK_STEPS[a.step - 1].detail.replace("the funder guidelines", `the ${a.funder} guidelines`)
                : a.state === "needs"
                  ? q!.text
                  : a.state === "blocked"
                    ? PORTAL_ERROR
                    : DONE_TEXT}
            </p>
          </div>

          {/* Your answer */}
          {a.state === "needs" && q && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/40 p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-amber-800">
                <MessageCircle className="h-4 w-4 text-amber-600" />
                Your answer · {q.topic}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {q.suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setChoice(s);
                      setFreeText("");
                    }}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      choice === s
                        ? "border-amber-500 bg-amber-500 text-white"
                        : "border-amber-300 bg-white text-slate-700 hover:border-amber-400"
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
                rows={3}
                className="mt-3 w-full resize-none rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <button
                onClick={submit}
                disabled={!canSubmit}
                className={`mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition-colors ${
                  canSubmit
                    ? "bg-blue-600 text-white shadow-sm hover:bg-blue-700"
                    : "cursor-not-allowed bg-slate-100 text-slate-400"
                }`}
              >
                <Send className="h-4 w-4" />
                Submit Response &amp; Resume Agent
              </button>
            </div>
          )}

          {/* Retry */}
          {a.state === "blocked" && (
            <button
              onClick={() => {
                useGrant.getState().retry(a.id);
                close();
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              Retry with PDF/A
            </button>
          )}

          {/* Work plan */}
          <h3 className="mt-8 text-sm font-extrabold text-slate-900">Work plan</h3>
          <div className="relative mt-5">
            <div className="absolute top-2 bottom-2 left-[11px] w-px bg-slate-200" />
            <ul className="space-y-6">
              {WORK_STEPS.map((s, i) => {
                const done = a.state === "complete" || i + 1 < a.step;
                const active = a.state !== "complete" && i + 1 === a.step;
                return (
                  <li key={s.name} className="relative flex gap-3.5">
                    <span
                      className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        done
                          ? "border-2 border-emerald-500 bg-white text-emerald-600"
                          : active
                            ? "border-[3px] border-amber-300 bg-white"
                            : "bg-slate-100"
                      }`}
                    >
                      {done ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : active ? (
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                      ) : null}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm leading-6 ${
                          active
                            ? "font-bold text-slate-900"
                            : done
                              ? "font-medium text-slate-600"
                              : "font-medium text-slate-400"
                        }`}
                      >
                        {s.name}
                      </div>
                      {active && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">{s.detail}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Documents it uses */}
          <div className="mt-8 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900">Documents it uses</h3>
            {needYou > 0 && (
              <span className="text-xs font-bold text-amber-600">
                {needYou} need{needYou === 1 ? "s" : ""} you
              </span>
            )}
          </div>
          <ul className="mt-4 space-y-5 pb-2">
            {usedDocs.map((d) => (
              <li key={d.id} className="flex gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    d.status === "verified" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                  }`}
                >
                  <Check className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900">{d.name}</span>
                    {d.status === "verified" && (
                      <span className="shrink-0 text-xs font-semibold text-emerald-600">Verified</span>
                    )}
                  </div>
                  {d.status !== "verified" && d.excerpt && (
                    <>
                      <p className="mt-0.5 text-xs text-slate-500">{d.description}</p>
                      <div className="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                        {d.excerpt}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => resolveDoc(d.id, "verified")}
                          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => resolveDoc(d.id, "verified")}
                          className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                        >
                          Upload newer
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Chip({ a }: { a: Agent }) {
  if (a.state === "needs")
    return (
      <span className="inline-flex shrink-0 items-center rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-700">
        Needs answer
      </span>
    );
  if (a.state === "blocked")
    return (
      <span className="inline-flex shrink-0 items-center rounded-full border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-600">
        Error · Retry
      </span>
    );
  if (a.state === "complete")
    return (
      <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
        Complete
      </span>
    );
  return (
    <span className="inline-flex shrink-0 items-center rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
      Drafting · {a.progress.toFixed(0)}%
    </span>
  );
}
