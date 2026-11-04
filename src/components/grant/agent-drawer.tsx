"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { IcCloseCircle, IcSend, IcQuote, IcCheck, IcRestart, IcQuestion, IcDocumentText, IcFileCheck } from "@/components/icons/solar";
import { useGrant, type Agent } from "@/lib/sim-store";
import { QUESTIONS, PORTAL_ERROR, DONE_TEXT, WORK_STEPS, formatEur } from "@/lib/grant-data";
import { requestUnblock } from "@/lib/unblock";
import { stateDot, moodOf } from "./agent-card";
import { AgentBuddy } from "./agent-buddy";
import { DocActions } from "./doc-actions";
import { FunderIntel } from "./funder-intel";
import { snack } from "./snackbar";

export function AgentDrawer() {
  const { agents, openAgentId, openAgent, docs, submitAnswer, retry, logUnblock, pulseAgent, setView } = useGrant();
  const live = agents.find((x) => x.id === openAgentId) ?? null;

  // Keep the last agent rendered while the drawer slides out.
  const [held, setHeld] = useState<Agent | null>(live);
  const [shown, setShown] = useState(false);

  // Render-time adjustment (per React docs): capture the live agent and
  // show the drawer at once; the effect below only schedules the unmount.
  if (live && held?.id !== live.id) {
    setHeld(live);
  }
  if (live && !shown) {
    setShown(true);
  }

  useEffect(() => {
    if (!live && shown) {
      const t = setTimeout(() => setShown(false), 430);
      return () => clearTimeout(t);
    }
  }, [live, shown]);

  const a = live ?? held;

  const [freeText, setFreeText] = useState("");
  const [choice, setChoice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // Reset the answer form whenever a different agent opens
  // (render-time adjustment, per React docs).
  const [prevId, setPrevId] = useState<number | null>(openAgentId);
  if (prevId !== openAgentId) {
    setPrevId(openAgentId);
    setChoice(null);
    setFreeText("");
  }

  if (!shown || !a) return null;

  const closing = !live;
  const q = a.question !== undefined ? QUESTIONS[a.question] : null;
  const canSubmit = a.state === "needs" && (choice !== null || freeText.trim().length > 0);

  const close = () => openAgent(null);

  /*
   * Confirm → API → unblock. The answer first goes to /api/unblock; only
   * when the server confirms does the agent resume. The snackbar then
   * reports what was unblocked and links straight to the working agent.
   */
  const submit = async () => {
    if (!canSubmit || sending) return;
    const answer = choice ?? freeText.trim();
    setSending(true);
    try {
      const data = await requestUnblock({
        action: "answer",
        agentId: a.id,
        answer,
        step: a.step,
      });
      submitAnswer(a.id, answer);
      logUnblock({
        by: "you",
        agentId: a.id,
        funder: a.funder,
        what: `Answered “${answer}”`,
        unblocked: data.agent?.stepName ?? WORK_STEPS[a.step - 1]?.name ?? "drafting",
      });
      pulseAgent(a.id);
      close();
      snack({
        tone: "agent",
        title: "Confirmed — agent unblocked",
        description: `${a.funder} · resumed at “${data.agent?.stepName ?? "drafting"}”.`,
        actionLabel: "View agent",
        onAction: () => {
          setView("agents");
          pulseAgent(a.id);
        },
      });
    } catch {
      snack({
        tone: "error",
        title: "Could not confirm",
        description: "The agent is still waiting — please try again.",
      });
    } finally {
      setSending(false);
    }
  };

  const retryNow = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      const data = await requestUnblock({ action: "retry", agentId: a.id, step: a.step });
      retry(a.id);
      logUnblock({
        by: "you",
        agentId: a.id,
        funder: a.funder,
        what: "Retried attachment as PDF/A",
        unblocked: data.agent?.stepName ?? WORK_STEPS[a.step - 1]?.name ?? "drafting",
      });
      pulseAgent(a.id);
      close();
      snack({
        tone: "agent",
        title: "Confirmed — agent unblocked",
        description: `${a.funder} · retried the upload — now ${data.agent?.stepName ?? "drafting again"}.`,
        actionLabel: "View agent",
        onAction: () => {
          setView("agents");
          pulseAgent(a.id);
        },
      });
    } catch {
      snack({
        tone: "error",
        title: "Could not retry",
        description: "The action was not completed — please try again.",
      });
    } finally {
      setRetrying(false);
    }
  };

  const docIds = ["satzung", "finanzplan"];
  const usedDocs = docIds.map((id) => docs.find((d) => d.id === id)!).filter(Boolean);
  const needYou = usedDocs.filter((d) => d.status !== "verified").length;

  /*
   * The drawer is portaled to <body>: ancestors carry entrance animations
   * whose transforms would otherwise become the containing block for this
   * fixed overlay and pin it to the content instead of the viewport.
   */
  return createPortal(
    <div
      className={`fixed inset-0 z-50 ${closing ? "pointer-events-none" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${a.funder} application`}
    >
      <div
        className={`absolute inset-0 bg-slate-900/25 ${
          closing ? "opacity-0 transition-opacity duration-400" : "animate-fade-in"
        }`}
        onClick={close}
      />
      <aside
        className={`absolute top-0 right-0 flex h-full w-full max-w-[460px] flex-col bg-white shadow-[-24px_0_64px_-24px_rgba(15,23,42,0.28)] ${
          closing
            ? "translate-x-full transition-transform duration-[430ms] ease-[cubic-bezier(0.4,0,1,1)]"
            : "animate-drawer-in"
        }`}
      >
        <div key={a.id} className="stagger flex-1 overflow-y-auto px-7 pt-7 pb-7">
          {/* Header */}
          <div className="flex items-start gap-3.5">
            <div className="relative shrink-0">
              <AgentBuddy size={54} mood={moodOf(a)} seed={a.id} float={false} />
              <span
                className={`absolute -right-0.5 -bottom-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white ${stateDot[a.state]}`}
              />
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <div className="text-xs text-slate-500">
                APP-{String(a.id).padStart(3, "0")} · {formatEur(a.amount)}
              </div>
              <h2 className="mt-0.5 truncate text-xl font-bold tracking-tight text-slate-900">{a.funder}</h2>
              <p className="mt-0.5 text-[13px] text-slate-500">{a.program}</p>
            </div>
            <button
              onClick={close}
              aria-label="Close"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300 hover:rotate-90 hover:bg-slate-50"
            >
              <IcCloseCircle size={16} />
            </button>
          </div>

          {/* The agent talks to you — buddy + speech bubble */}
          <div className="mt-6 flex items-start gap-3">
            <AgentBuddy size={44} mood={moodOf(a)} seed={a.id} className="mt-1" />
            <div className="relative flex-1 rounded-2xl rounded-tl-md bg-blue-50/80 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
                  <IcQuote size={15} className="text-blue-600" />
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
          </div>

          {/* Your answer — the whole team waits until you respond */}
          {a.state === "needs" && q && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50/40 p-4">
              <div className="flex items-center gap-1.5 text-sm font-bold text-amber-800">
                <IcQuestion size={15} className="text-amber-600" />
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
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-300 ${
                      choice === s
                        ? "border-amber-500 bg-amber-500 text-white shadow-[0_4px_12px_-4px_rgba(245,158,11,0.5)]"
                        : "border-amber-300 bg-white text-slate-700 hover:border-amber-400 hover:shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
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
                className="mt-3 w-full resize-none rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-800 transition-colors duration-300 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
              />
              <button
                onClick={submit}
                disabled={!canSubmit || sending}
                className={`mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition-all duration-300 ${
                  canSubmit && !sending
                    ? "cursor-pointer bg-blue-600 text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)] hover:bg-blue-700"
                    : canSubmit && sending
                      ? "cursor-wait bg-blue-400 text-white"
                      : "cursor-not-allowed bg-slate-100 text-slate-400"
                }`}
              >
                <IcSend size={15} className={sending ? "animate-pulse" : ""} />
                {sending ? "Confirming…" : "Submit Response & Resume Agent"}
              </button>
            </div>
          )}

          {/* Retry */}
          {a.state === "blocked" && (
            <button
              onClick={retryNow}
              disabled={retrying}
              className={`mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.6)] transition-all duration-300 ${
                retrying ? "cursor-wait bg-blue-400" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              <IcRestart size={15} className={retrying ? "animate-pulse" : ""} />
              {retrying ? "Confirming…" : "Retry with PDF/A"}
            </button>
          )}

          {/* Work plan */}
          <h3 className="mt-8 text-sm font-bold text-slate-900">Work plan</h3>
          <div className="relative mt-5">
            <div className="absolute top-2 bottom-2 left-[11px] w-px bg-slate-200" />
            <ul className="space-y-6">
              {WORK_STEPS.map((s, i) => {
                const done = a.state === "complete" || i + 1 < a.step;
                const active = a.state !== "complete" && i + 1 === a.step;
                return (
                  <li key={s.name} className="relative flex gap-3.5">
                    <span
                      className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-500 ${
                        done
                          ? "border-2 border-emerald-500 bg-white text-emerald-600"
                          : active
                            ? "border-[3px] border-amber-300 bg-white"
                            : "bg-slate-100"
                      }`}
                    >
                      {done ? (
                        <IcCheck size={13} />
                      ) : active ? (
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                      ) : null}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm leading-6 transition-colors duration-500 ${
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

          {/* Funder intel — pulled live from the free Wikipedia API */}
          <FunderIntel key={a.funder} funder={a.funder} />

          {/* Documents it uses */}
          <div className="mt-8 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Documents it uses</h3>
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
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-500 ${
                    d.status === "verified" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                  }`}
                >
                  {d.status === "verified" ? <IcFileCheck size={16} /> : <IcDocumentText size={16} />}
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
                    </>
                  )}
                  {d.status !== "verified" && <DocActions doc={d} />}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>,
    document.body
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
