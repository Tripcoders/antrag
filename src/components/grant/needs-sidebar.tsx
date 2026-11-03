"use client";

import { useEffect, useRef } from "react";
import {
  IcQuestion,
  IcClipboardList,
  IcCloudUpload,
  IcFilePen,
  IcDocumentText,
  IcFileCheck,
  IcAltArrowRight,
} from "@/components/icons/solar";
import { useGrant, Agent } from "@/lib/sim-store";
import { QUESTIONS } from "@/lib/grant-data";
import { stateDot, moodOf } from "./agent-card";
import { AgentBuddy } from "./agent-buddy";

/**
 * The scroll-aware sticky pattern for the sidebar:
 *  · If the card fits in the visible scroll area, it pins gently below the
 *    top edge — the whole card is always in sight.
 *  · If the card is taller than the viewport, it first scrolls with the
 *    page (so you can read the top), and once you scroll past it, its
 *    BOTTOM pins into view — nothing is ever out of reach.
 */
function useStickyWithinViewport() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const scroller = el.closest("main");
    if (!scroller) return;

    const MARGIN = 24;
    const update = () => {
      const height = el.offsetHeight;
      const visible = scroller.clientHeight;
      // Fits? Pin at the top margin. Taller? Pin so the bottom stays reachable.
      const top = height + MARGIN * 2 <= visible ? MARGIN : visible - height - MARGIN;
      el.style.top = `${top}px`;
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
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
  const { agents, docs, resolveDoc } = useGrant();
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
      className="sticky self-start rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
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

                {d.status === "upload" && (
                  <button
                    onClick={() => resolveDoc(d.id, "verified")}
                    className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-2 text-sm font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300 hover:border-slate-300 hover:bg-slate-50"
                  >
                    <IcCloudUpload size={15} className="text-slate-500" />
                    Upload file
                  </button>
                )}

                {d.status === "confirm" && (
                  <>
                    <div className="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                      {d.excerpt}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => resolveDoc(d.id, "verified")}
                        className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors hover:bg-blue-700"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => resolveDoc(d.id, "verified")}
                        className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50"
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
    </aside>
  );
}
