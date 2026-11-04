"use client";

import { useEffect, useRef } from "react";
import {
  IcQuestion,
  IcClipboardList,
  IcFilePen,
  IcDocumentText,
  IcFileCheck,
  IcAltArrowRight,
  IcRadar,
} from "@/components/icons/solar";
import { useGrant, Agent, type UnblockEntry } from "@/lib/sim-store";
import { QUESTIONS, formatSize } from "@/lib/grant-data";
import { stateDot, moodOf } from "./agent-card";
import { AgentBuddy } from "./agent-buddy";
import { DocActions } from "./doc-actions";

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/**
 * The sticky pattern for the sidebar — nothing ever gets cut off:
 *  · The card pins a whisper below the header as soon as its top reaches
 *    that line, so the "Needs from you" heading is always in sight.
 *  · When the card is taller than the visible area it scrolls INTERNALLY
 *    (thin, quiet scrollbar) — every entry stays reachable without the
 *    card ever drifting away or clipping at the bottom edge.
 */
function useStickyWithinViewport() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scroller = el.closest("main");
    if (!scroller) return;

    const MARGIN = 20;
    const update = () => {
      const visible = scroller.clientHeight;
      el.style.top = `${MARGIN}px`;
      el.style.maxHeight = `${Math.max(260, visible - MARGIN * 2)}px`;
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(scroller);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return ref;
}

function MiniAvatar({ a }: { a: Agent }) {
  return (
    <div className="relative shrink-0">
      <AgentBuddy size={26} mood={moodOf(a)} seed={a.id} float={false} className="ml-0.5" />
      <span
        className={`absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full ring-2 ring-white ${stateDot[a.state]}`}
      />
    </div>
  );
}

export function NeedsSidebar({ onOpenAgent }: { onOpenAgent: (id: number) => void }) {
  const { agents, docs, unblocks } = useGrant();
  const asideRef = useStickyWithinViewport();
  const needsAgents = agents.filter((a) => a.state === "needs");
  const pendingDocs = docs.filter((d) => d.status !== "verified");
  const totalNeeds = needsAgents.length + pendingDocs.length;
  const orderedDocs = [...docs].sort((a, b) => {
    const rank = (s: string) => (s === "verified" ? 1 : 0);
    return rank(a.status) - rank(b.status);
  });

  return (
    <aside
      ref={asideRef}
      className="sidebar-scroll sticky self-start overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">Needs from you</h2>
        <span
          className={`flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-sm font-bold tabular-nums transition-colors duration-500 ${
            totalNeeds > 0 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-500"
          }`}
        >
          {totalNeeds}
        </span>
      </div>
      <p className="mt-1 text-[13px] text-slate-500">Each one unblocks agents straight away.</p>

      {/* Questions */}
      <div className="mt-6">
        <div className="flex items-center gap-2">
          <IcQuestion size={15} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-900">Questions</span>
          <span className="text-sm text-slate-400">{needsAgents.length}</span>
        </div>

        {needsAgents.length === 0 ? (
          <p className="mt-3 text-[13px] text-slate-500">No open questions.</p>
        ) : (
          <>
            <ul className="mt-3 space-y-3">
              {needsAgents.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <button
                    onClick={() => onOpenAgent(a.id)}
                    className="group -mx-1.5 flex w-full cursor-pointer items-start gap-2.5 rounded-xl p-1.5 text-left transition-colors duration-300 hover:bg-slate-50"
                  >
                    <MiniAvatar a={a} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-bold text-slate-900">{a.funder}</span>
                      <span className="mt-0.5 line-clamp-2 block text-xs leading-snug text-slate-500">
                        {QUESTIONS[a.question ?? 0].text}
                      </span>
                    </span>
                    <IcAltArrowRight size={14} className="mt-1 shrink-0 text-slate-300 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-slate-500" />
                  </button>
                </li>
              ))}
            </ul>
            {needsAgents.length > 5 && (
              <p className="mt-3 text-xs text-slate-400">+{needsAgents.length - 5} more in the list</p>
            )}
          </>
        )}
      </div>

      <div className="my-6 border-t border-slate-100" />

      {/* Project documents */}
      <div>
        <div className="flex items-center gap-2">
          <IcClipboardList size={15} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-900">Project documents</span>
          <span className="text-sm text-slate-400">{docs.filter((d) => d.status === "verified").length}/{docs.length}</span>
        </div>

        <ul className="mt-4 space-y-5">
          {orderedDocs.map((d) => (
            <li key={d.id} className="flex gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                  d.status === "upload"
                    ? "bg-amber-50 text-amber-600"
                    : d.status === "confirm"
                      ? "bg-blue-50 text-blue-600"
                      : "bg-emerald-50 text-emerald-600"
                }`}
              >
                {d.status === "upload" ? (
                  <IcFilePen size={16} />
                ) : d.status === "confirm" ? (
                  <IcDocumentText size={16} />
                ) : (
                  <IcFileCheck size={16} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900">{d.name}</span>
                  {d.status === "verified" && (
                    <span className="shrink-0 text-xs font-semibold text-emerald-600">Verified</span>
                  )}
                </div>
                {d.description && <p className="mt-0.5 text-xs leading-snug text-slate-500">{d.description}</p>}
                {d.status === "verified" && d.file && (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                    <IcFileCheck size={11} className="text-emerald-500" />
                    <span className="truncate">{d.file.name}</span>
                    <span className="shrink-0 text-slate-300">· {formatSize(d.file.size)}</span>
                  </p>
                )}

                {d.status === "confirm" && d.excerpt && (
                  <div className="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                    {d.excerpt}
                  </div>
                )}

                {d.status !== "verified" && <DocActions doc={d} />}
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="my-6 border-t border-slate-100" />

      {/* Unblock log — a traceable overview of everything that was freed */}
      <div>
        <div className="flex items-center gap-2">
          <IcRadar size={15} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-900">Unblock log</span>
          <span className="text-sm text-slate-400">{unblocks.length}</span>
        </div>

        {unblocks.length === 0 ? (
          <p className="mt-3 text-[13px] leading-snug text-slate-500">
            Nothing unblocked yet. Answer a question or confirm a document — every unblock lands
            here so you can trace it.
          </p>
        ) : (
          <ul className="mt-3.5 space-y-3">
            {unblocks.slice(0, 6).map((u: UnblockEntry) => (
              <li key={u.id} className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    u.by === "you" ? "bg-blue-50 text-blue-700" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {u.by === "you" ? "You" : "Auto"}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-bold text-slate-900">
                    {u.funder}
                  </span>
                  <span className="block text-xs leading-snug text-slate-500">
                    {u.what} → <span className="font-medium text-slate-600">{u.unblocked}</span>
                  </span>
                </span>
                <span className="shrink-0 pt-0.5 text-[10.5px] tabular-nums text-slate-300">
                  {timeOf(u.at)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {unblocks.length > 6 && (
          <p className="mt-3 text-xs text-slate-400">+{unblocks.length - 6} earlier entries</p>
        )}
      </div>
    </aside>
  );
}
