"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { OriginButton } from "@/components/ui/origin-button";
import { IcUsersGroup } from "@/components/icons/solar";
import type { Workspace } from "@/lib/grant-data";

/**
 * ConfirmSwitch — the guard between workspaces.
 *
 * Choosing another organisation in the header never switches silently:
 * this modal rises up, names both sides of the move and asks for a
 * deliberate confirm. Cancelling (or Escape, or the veil) returns you
 * exactly where you were.
 */

interface ConfirmSwitchProps {
  current: Workspace;
  target: Workspace;
  onConfirm: () => void;
  onCancel: () => void;
}

function OrgBadge({ ws, active }: { ws: Workspace; active?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-white p-[3px] transition-shadow duration-300 ${
        active ? "border-blue-300 ring-2 ring-blue-100" : "border-slate-200"
      } h-10 w-10`}
    >
      <img src={ws.logo} alt="" draggable={false} className="h-full w-full rounded-full object-contain" />
    </span>
  );
}

export function ConfirmSwitch({ current, target, onConfirm, onCancel }: ConfirmSwitchProps) {
  const [mounted, setMounted] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  // Unmount is scheduled so the exit animation can play first.
  const dismiss = () => {
    if (leaving) return;
    setLeaving(true);
    setTimeout(() => setMounted(false), 240);
  };

  useEffect(() => {
    document.body.style.overflow = "hidden";
    confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        dismiss();
        onCancel();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Switch organisation"
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
    >
      {/* The veil */}
      <div
        onClick={() => {
          dismiss();
          onCancel();
        }}
        className={`absolute inset-0 bg-slate-900/30 backdrop-blur-[2px] transition-opacity duration-[240ms] ${
          leaving ? "opacity-0" : "animate-fade-in"
        }`}
      />

      {/* The card — wide enough that both sides of the move, the reason
          and the two actions all breathe without a single truncation. */}
      <div
        className={`relative w-full max-w-[600px] rounded-[24px] border border-slate-200/80 bg-white p-7 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_64px_-24px_rgba(15,23,42,0.28)] ${
          leaving ? "animate-modal-out" : "animate-modal-in"
        }`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <IcUsersGroup size={22} />
        </div>
        <h2 className="mt-4 text-[19px] font-bold tracking-tight text-slate-900">
          Switch organisation?
        </h2>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">
          You are about to leave this workspace and open another one. Agents and drafts stay
          tied to their own organisation — nothing is lost.
        </p>

        {/* From → to */}
        <div className="mt-5 flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <OrgBadge ws={current} />
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold tracking-[0.08em] text-slate-400 uppercase">
                From
              </div>
              <div className="truncate text-[13.5px] font-semibold text-slate-700">
                {current.name}
              </div>
            </div>
          </div>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden className="shrink-0 text-slate-300">
            <path d="M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div className="flex min-w-0 flex-1 items-center justify-end gap-3 text-right">
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold tracking-[0.08em] text-slate-400 uppercase">
                To
              </div>
              <div className="truncate text-[13.5px] font-semibold text-slate-900">
                {target.name}
              </div>
            </div>
            <OrgBadge ws={target} active />
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <OriginButton
            variant="outline"
            onClick={() => {
              dismiss();
              onCancel();
            }}
            className="flex-1 rounded-xl py-2.5 font-semibold"
          >
            Cancel
          </OriginButton>
          <OriginButton
            ref={confirmRef}
            variant="primary"
            onClick={() => {
              dismiss();
              onConfirm();
            }}
            className="flex-1 rounded-xl py-2.5 font-bold"
          >
            Switch organisation
          </OriginButton>
        </div>
      </div>
    </div>,
    document.body
  );
}
