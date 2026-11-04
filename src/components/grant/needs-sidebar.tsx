"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  IcCalendar,
  IcClipboardList,
  IcClock,
  IcDocumentText,
  IcFileCheck,
  IcFilePen,
  IcRadar,
} from "@/components/icons/solar";
import { useGrant, Agent, type UnblockEntry } from "@/lib/sim-store";
import { formatSize } from "@/lib/grant-data";
import { deadlineInfo, fmtDayLabel, fmtStamp, fmtTime, fmtToday } from "@/lib/time";
import { stateDot, moodOf } from "./agent-card";
import { AgentBuddy } from "./agent-buddy";
import { DocActions } from "./doc-actions";

/**
 * The sticky pattern for the sidebar — nothing ever gets cut off:
 *  · The card pins a whisper below the header as soon as its top reaches
 *    that line, so the heading is always in sight.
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

  /*
   * Deadlines — the five applications whose funder portals close soonest.
   * Applications already submitted (complete) drop out; what is left is
   * the honest "how long do I still have to submit" list.
   */
  const open = useMemo(() => agents.filter((a) => a.state !== "complete"), [agents]);
  const deadlines = useMemo(
    () => [...open].sort((a, b) => a.closesIn - b.closesIn).slice(0, 5),
    [open]
  );
  const soonCount = useMemo(() => open.filter((a) => a.closesIn <= 7).length, [open]);

  const pendingDocs = docs.filter((d) => d.status !== "verified");
  const verifiedDocs = docs.filter((d) => d.status === "verified");
  const lastVerifiedAt = verifiedDocs.reduce<string | null>(
    (acc, d) => (d.verifiedAt && (!acc || d.verifiedAt > acc) ? d.verifiedAt : acc),
    null
  );

  // History, grouped by calendar day: Today → Yesterday → dates.
  const logGroups = useMemo(() => {
    const groups: { label: string; entries: UnblockEntry[] }[] = [];
    for (const u of unblocks) {
      const label = fmtDayLabel(u.at);
      const g = groups.find((x) => x.label === label);
      if (g) g.entries.push(u);
      else groups.push({ label, entries: [u] });
    }
    return groups;
  }, [unblocks]);

  return (
    <aside
      ref={asideRef}
      className="sidebar-scroll sticky self-start overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      {/* Today — the whole sidebar is structured by time and date */}
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900">Today</h2>
        <span className="text-[12px] whitespace-nowrap text-slate-400">{fmtToday()}</span>
      </div>
      <p className="mt-1 text-[13px] text-slate-500">
        Deadlines, documents and every unblock — with times.
      </p>

      {/* Deadlines — closing dates and the days left to submit */}
      <div className="mt-6">
        <div className="flex items-center gap-2">
          <IcCalendar size={15} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-900">Closing soon</span>
          <span
            className={`text-sm font-semibold ${
              soonCount > 0 ? "text-amber-600" : "text-slate-400"
            }`}
          >
            {soonCount > 0 ? `${soonCount} within 7 days` : ""}
          </span>
        </div>

        <ul className="mt-3 space-y-1.5">
          {deadlines.map((a) => {
            const dl = deadlineInfo(a.closesIn);
            return (
              <li key={a.id}>
                <button
                  onClick={() => onOpenAgent(a.id)}
                  title={`Open ${a.funder}`}
                  className="group -mx-1.5 flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors duration-300 hover:bg-slate-50"
                >
                  <MiniAvatar a={a} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold text-slate-900">
                      {a.funder}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-[11px] whitespace-nowrap text-slate-400">
                      <IcClock size={11} className="shrink-0" />
                      closes {fmtTime(dl.date)} · {dl.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold whitespace-nowrap ${dl.chipCls}`}
                  >
                    {dl.chip}
                  </span>
                </button>
              </li>
            );
          })}
          {deadlines.length === 0 && (
            <li className="text-[13px] text-slate-500">Every application has been submitted.</li>
          )}
        </ul>
        {open.length > deadlines.length && deadlines.length > 0 && (
          <p className="mt-2.5 text-xs text-slate-400">
            {open.length - deadlines.length} more applications close later
          </p>
        )}
      </div>

      <div className="my-6 border-t border-slate-100" />

      {/* Project documents — only the ones that still need you; the rest is one line */}
      <div>
        <div className="flex items-center gap-2">
          <IcClipboardList size={15} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-900">Project documents</span>
          <span className="text-sm text-slate-400">
            {verifiedDocs.length}/{docs.length}
          </span>
        </div>

        {pendingDocs.length === 0 ? (
          <p className="mt-3 text-[13px] text-slate-500">
            All documents verified — every agent has what it needs.
          </p>
        ) : (
          <ul className="mt-4 space-y-5">
            {pendingDocs.map((d) => (
              <li key={d.id} className="flex gap-3">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                    d.status === "upload" ? "bg-amber-50 text-amber-600" : "bg-blue-50 text-blue-600"
                  }`}
                >
                  {d.status === "upload" ? (
                    <IcFilePen size={16} />
                  ) : (
                    <IcDocumentText size={16} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-900">{d.name}</span>
                  {d.description && (
                    <p className="mt-0.5 text-xs leading-snug text-slate-500">{d.description}</p>
                  )}

                  {d.status === "confirm" && d.excerpt && (
                    <div className="mt-2 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                      {d.excerpt}
                    </div>
                  )}

                  {d.file && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
                      <IcFileCheck size={11} className="shrink-0 text-blue-500" />
                      <span className="truncate">{d.file.name}</span>
                      <span className="shrink-0 text-slate-300">
                        · {formatSize(d.file.size)} · staged {fmtStamp(d.file.at)}
                      </span>
                    </p>
                  )}

                  <DocActions doc={d} />
                </div>
              </li>
            ))}
          </ul>
        )}

        {verifiedDocs.length > 0 && (
          <p className="mt-4 flex items-start gap-1.5 text-[11.5px] leading-snug text-slate-400">
            <IcFileCheck size={12} className="mt-0.5 shrink-0 text-emerald-500" />
            <span>
              {verifiedDocs.length} verified{lastVerifiedAt ? ` · latest ${fmtStamp(lastVerifiedAt)}` : ""}
              {" — "}
              {verifiedDocs.map((d) => d.name).join(" · ")}
            </span>
          </p>
        )}
      </div>

      <div className="my-6 border-t border-slate-100" />

      {/* Unblock log — traceable history, grouped by day */}
      <div>
        <div className="flex items-center gap-2">
          <IcRadar size={15} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-900">Unblock log</span>
          <span className="text-sm text-slate-400">{unblocks.length}</span>
        </div>

        {unblocks.length === 0 ? (
          <p className="mt-3 text-[13px] leading-snug text-slate-500">
            Nothing unblocked yet. Answer a question or confirm a document — every unblock lands
            here with its time, so you can always trace what happened and when.
          </p>
        ) : (
          <div className="mt-3.5">
            {logGroups.slice(0, 3).map((g) => (
              <div key={g.label}>
                <p className="text-[10.5px] font-bold tracking-[0.07em] whitespace-nowrap text-slate-400 uppercase">
                  {g.label}
                </p>
                <ul className="mt-2 mb-3 space-y-2.5">
                  {g.entries.map((u: UnblockEntry) => (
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
                        {fmtTime(u.at)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {unblocks.length > logGroups.slice(0, 3).reduce((n, g) => n + g.entries.length, 0) && (
              <p className="text-xs text-slate-400">
                +
                {unblocks.length -
                  logGroups.slice(0, 3).reduce((n, g) => n + g.entries.length, 0)}{" "}
                earlier entries
              </p>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
