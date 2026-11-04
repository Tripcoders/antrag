"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { OriginButton } from "@/components/ui/origin-button";
import {
  IcCheckCircle,
  IcClipboardList,
  IcCloudUpload,
  IcDocumentText,
  IcQuestion,
  IcRadar,
  IcRocket,
} from "@/components/icons/solar";
import { useGrant } from "@/lib/sim-store";
import { fmtTime } from "@/lib/time";

/**
 * AutopilotReport — the value made visible.
 *
 * Flipping the switch should never feel like handing over a black box.
 * This report opens from the header chip whenever Autopilot is on and
 * shows, in one glance: what it has already handled for you (with the
 * time each action took you off your plate), the four things it takes
 * over while it is on, and the trace of its most recent decisions —
 * the same entries the unblock log keeps.
 */

/** Rough minutes of admin each handled item saves — labelled as an estimate. */
const MINUTES_PER_UNBLOCK = 4;
const MINUTES_PER_DOC = 6;

const HANDLES = [
  {
    icon: IcQuestion,
    cls: "text-amber-600",
    text: "Answers routine questions with the suggested response",
  },
  {
    icon: IcCloudUpload,
    cls: "text-rose-500",
    text: "Retries portal uploads the moment they are rejected",
  },
  {
    icon: IcDocumentText,
    cls: "text-teal-600",
    text: "Verifies project documents as they arrive",
  },
  {
    icon: IcClipboardList,
    cls: "text-blue-600",
    text: "Traces every action in the log — nothing happens silently",
  },
] as const;

function ReportStat({ value, label, cls }: { value: string; label: string; cls: string }) {
  return (
    <div className="flex-1 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
      <div className={`text-[22px] leading-none font-bold tabular-nums ${cls}`}>{value}</div>
      <div className="mt-1.5 text-[11px] leading-tight font-semibold text-slate-500">{label}</div>
    </div>
  );
}

export function AutopilotReport({ onClose }: { onClose: () => void }) {
  const { unblocks, docs, setView, setAutopilot } = useGrant();
  const [leaving, setLeaving] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const dismiss = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(onClose, 240);
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const handled = unblocks.filter((u) => u.by === "autopilot");
  // Every verified document carries the same traced sentence — counting
  // those entries gives the honest per-document number.
  const docsVerified = handled.filter((u) => u.what === "Autopilot verified the document").length;
  const unblocked = handled.length - docsVerified;
  const minutes = unblocked * MINUTES_PER_UNBLOCK + docsVerified * MINUTES_PER_DOC;
  const trace = handled.slice(0, 5);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Autopilot report"
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
    >
      {/* The veil */}
      <div
        onClick={dismiss}
        className={`absolute inset-0 bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-[240ms] ${
          leaving ? "opacity-0" : "animate-fade-in"
        }`}
      />

      {/* The card — wide so the stats, the takeover list and the trace all
          fit on their lines and the two actions span with real spacing. */}
      <div
        className={`relative max-h-[86vh] w-full max-w-[640px] overflow-y-auto rounded-[24px] border border-slate-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_64px_-24px_rgba(15,23,42,0.28)] ${
          leaving ? "animate-modal-out" : "animate-modal-in"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <IcRocket size={22} />
          </div>
          <button
            ref={closeRef}
            onClick={dismiss}
            aria-label="Close report"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors duration-300 hover:bg-slate-100 hover:text-slate-600"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <h2 className="mt-4 text-[19px] font-bold tracking-tight text-slate-900">
          Autopilot report
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
          What Autopilot has handled for you since you turned it on — and what it takes over
          while it stays on.
        </p>

        {/* The value, in numbers */}
        <div className="mt-5 flex gap-2.5">
          <ReportStat value={String(unblocked)} label="agents unblocked" cls="text-blue-600" />
          <ReportStat value={String(docsVerified)} label="documents verified" cls="text-teal-600" />
          <ReportStat value={`≈ ${minutes} min`} label="of admin handled" cls="text-slate-900" />
        </div>

        {/* What it takes over while on */}
        <div className="mt-6">
          <div className="flex items-center gap-2 text-[12.5px] font-bold tracking-[0.06em] text-slate-400 uppercase">
            <IcRocket size={13} />
            What it handles while on
          </div>
          <ul className="mt-3 space-y-2.5">
            {HANDLES.map(({ icon: Icon, cls, text }) => (
              <li key={text} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100/80">
                  <Icon size={13} className={cls} />
                </span>
                <span className="text-[13px] leading-snug text-slate-600">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* The trace — same entries the unblock log keeps */}
        <div className="mt-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12.5px] font-bold tracking-[0.06em] text-slate-400 uppercase">
              <IcRadar size={13} />
              Recent autopilot actions
            </div>
            <span className="text-[11px] font-semibold text-slate-400">{handled.length} total</span>
          </div>
          {trace.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3.5 text-[12.5px] leading-relaxed text-slate-500">
              Nothing yet — it acts the moment an agent waits or a document arrives.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {trace.map((u) => (
                <li
                  key={u.id}
                  className="flex items-start gap-2.5 rounded-xl px-2 py-1.5 transition-colors duration-200 hover:bg-slate-50"
                >
                  <IcCheckCircle size={14} className="mt-0.5 shrink-0 text-emerald-500" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12.5px] font-bold text-slate-800">
                      {u.funder}
                    </span>
                    <span className="block text-[12px] leading-snug text-slate-500">
                      {u.what}
                    </span>
                  </span>
                  <span className="shrink-0 pt-0.5 text-[10.5px] tabular-nums text-slate-300">
                    {fmtTime(u.at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-7 flex items-center gap-3">
          <OriginButton
            variant="outline"
            onClick={() => {
              dismiss();
              setAutopilot();
            }}
            className="flex-1 rounded-xl py-2.5 font-semibold"
          >
            Turn Autopilot off
          </OriginButton>
          <OriginButton
            variant="primary"
            onClick={() => {
              dismiss();
              setView("agents");
            }}
            className="flex-1 rounded-xl py-2.5 font-bold"
          >
            View agents
          </OriginButton>
        </div>
      </div>
    </div>,
    document.body
  );
}
