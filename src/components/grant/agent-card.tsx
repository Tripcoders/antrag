"use client";

import { useEffect, useRef, useState } from "react";
import { IcDangerTriangle, IcDangerCircle, IcCheck, IcPaperclip, IcAltArrowRight } from "@/components/icons/solar";
import { Agent, useGrant } from "@/lib/sim-store";
import { formatEur, QUESTIONS, PORTAL_ERROR, DONE_TEXT, WORK_STEPS } from "@/lib/grant-data";
import { requestUnblock } from "@/lib/unblock";
import { snack } from "./snackbar";
import { AgentBuddy, type BuddyMood } from "./agent-buddy";

export const stateDot: Record<string, string> = {
  drafting: "bg-blue-600",
  needs: "bg-amber-500",
  blocked: "bg-rose-500",
  complete: "bg-emerald-500",
};

export const segFill: Record<string, string> = {
  drafting: "bg-blue-600",
  needs: "bg-amber-500",
  blocked: "bg-rose-400",
  complete: "bg-emerald-500",
};

/** Each agent state maps to a buddy expression. */
export const moodOf = (a: Agent): BuddyMood =>
  a.state === "needs"
    ? "asking"
    : a.state === "blocked"
      ? "blocked"
      : a.state === "complete"
        ? "happy"
        : "working";

export function StateChip({ state }: { state: Agent["state"] }) {
  if (state === "drafting")
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10.5px] font-semibold text-blue-700">
        <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
        Drafting
      </span>
    );
  if (state === "needs")
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-700">
        <IcDangerTriangle size={12} />
        Needs answer
      </span>
    );
  if (state === "blocked")
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-rose-600">
        <IcDangerCircle size={12} />
        Error · Retry
      </span>
    );
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
      <IcCheck size={12} />
      Complete
    </span>
  );
}

const panelByState: Record<Agent["state"], { box: string; label: string; labelClass: string; bodyClass: string }> = {
  drafting: {
    box: "bg-blue-50/70",
    label: "Drafting",
    labelClass: "text-slate-600",
    bodyClass: "text-slate-600",
  },
  needs: {
    box: "border border-amber-200 bg-amber-50",
    label: "Asks you",
    labelClass: "text-amber-800",
    bodyClass: "text-slate-700",
  },
  blocked: {
    box: "bg-rose-50",
    label: "Stopped",
    labelClass: "text-rose-700",
    bodyClass: "text-rose-900/80",
  },
  complete: {
    box: "bg-emerald-50",
    label: "Done",
    labelClass: "text-emerald-800",
    bodyClass: "text-slate-600",
  },
};

export function AgentPanelBody({ a }: { a: Agent }) {
  const p = panelByState[a.state];
  const body =
    a.state === "drafting"
      ? WORK_STEPS[a.step - 1].detail.replace("the funder guidelines", `the ${a.funder} guidelines`)
      : a.state === "needs"
        ? QUESTIONS[a.question ?? 0].text
        : a.state === "blocked"
          ? PORTAL_ERROR
          : DONE_TEXT;

  return (
    <div className={`rounded-xl px-2.5 py-3 ${p.box}`}>
      <div className="flex items-center justify-between gap-1">
        <span className={`truncate text-[10.5px] font-semibold tracking-tight ${p.labelClass}`}>
          {a.state === "drafting"
            ? `Step ${a.step} of ${WORK_STEPS.length} · ${WORK_STEPS[a.step - 1].name}`
            : a.state === "needs"
              ? "Asks you"
              : a.state === "blocked"
                ? "Stopped"
                : "Done"}
        </span>
        <StateChip state={a.state} />
      </div>
      <p className={`mt-2.5 text-[13px] leading-relaxed ${p.bodyClass}`}>{body}</p>
    </div>
  );
}

export function AgentCard({ a, onOpen }: { a: Agent; onOpen: (id: number) => void }) {
  const [retrying, setRetrying] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const hot = useGrant((s) => s.highlightAgentId) === a.id;

  // A snackbar link landed here: glide the card into view, then pulse.
  useEffect(() => {
    if (hot) cardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [hot]);

  const action =
    a.state === "needs"
      ? { label: "Answer", cls: "text-amber-600" }
      : a.state === "blocked"
        ? { label: "Retry", cls: "text-rose-600" }
        : { label: "Open", cls: "text-blue-600" };

  const doRetry = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      const data = await requestUnblock({ action: "retry", agentId: a.id, step: a.step });
      useGrant.getState().retry(a.id);
      useGrant.getState().logUnblock({
        by: "you",
        agentId: a.id,
        funder: a.funder,
        what: "Retried attachment as PDF/A",
        unblocked: data.agent?.stepName ?? WORK_STEPS[a.step - 1]?.name ?? "drafting",
      });
      useGrant.getState().pulseAgent(a.id);
      snack({
        tone: "agent",
        title: "Confirmed — agent unblocked",
        description: `${a.funder} · retried the upload — now ${data.agent?.stepName ?? "drafting again"}.`,
        actionLabel: "View agent",
        onAction: () => {
          useGrant.getState().setView("agents");
          useGrant.getState().pulseAgent(a.id);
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

  return (
    <article
      ref={cardRef}
      onClick={() => onOpen(a.id)}
      className={`relative cursor-pointer rounded-2xl border bg-white p-5 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-18px_rgba(15,23,42,0.18)] ${
        a.state === "needs"
          ? "border-amber-300 ring-1 ring-amber-200"
          : a.state === "drafting"
            ? "working-ring border-blue-200/70"
            : "border-slate-200"
      } ${hot ? "agent-pulse" : ""}`}
    >
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <AgentBuddy size={40} mood={moodOf(a)} seed={a.id} />
          <span
            className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-white ${stateDot[a.state]}`}
          />
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-bold text-slate-900">{a.funder}</h3>
          <p className="truncate text-[13px] text-slate-500">{a.program}</p>
        </div>
      </div>

      <div className="mt-4">
        <AgentPanelBody a={a} />
      </div>

      <div className="mt-4 flex gap-1">
        {WORK_STEPS.map((s, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors duration-700 ${
              a.progress >= s.base ? segFill[a.state] : "bg-slate-100"
            }`}
          />
        ))}
      </div>

      <div className="mt-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold tabular-nums text-slate-900">{formatEur(a.amount)}</span>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <IcPaperclip size={12} />
            {a.docs} {a.docs === 1 ? "doc" : "docs"} open
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (a.state === "blocked") {
              doRetry();
            } else {
              onOpen(a.id);
            }
          }}
          className={`group/act flex cursor-pointer items-center gap-0.5 text-xs font-bold ${action.cls}`}
        >
          {retrying && a.state === "blocked" ? "Retrying…" : action.label}
          <IcAltArrowRight size={13} className="transition-transform duration-300 group-hover/act:translate-x-0.5" />
        </button>
      </div>
    </article>
  );
}
