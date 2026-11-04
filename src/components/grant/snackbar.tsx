"use client";

import { create } from "zustand";
import { IcCheck, IcDangerCircle, IcDangerTriangle } from "@/components/icons/solar";
import { AgentBuddyInline } from "./agent-buddy";
import { cn } from "@/lib/utils";

/**
 * Snackbar — the quiet confirmation layer.
 * Every completed action lands here: what was confirmed, what the agent
 * unblocked, and a click-through that takes you straight to the agent
 * working again (highlighted). Auto-dismisses; stacks to three.
 */

export interface Snack {
  id: number;
  tone: "success" | "error" | "agent" | "warning";
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  leaving?: boolean;
}

interface SnackStore {
  snacks: Snack[];
  push: (s: Omit<Snack, "id" | "leaving">) => void;
  dismiss: (id: number) => void;
  remove: (id: number) => void;
}

let snackId = 0;
const VISIBLE_MS = 6200;
const LEAVE_MS = 300;

export const useSnacks = create<SnackStore>((set, get) => ({
  snacks: [],
  push: (s) => {
    const id = ++snackId;
    set((st) => ({ snacks: [...st.snacks, { ...s, id }].slice(-3) }));
    window.setTimeout(() => get().dismiss(id), VISIBLE_MS);
  },
  dismiss: (id) => {
    const found = get().snacks.find((s) => s.id === id);
    if (!found || found.leaving) return;
    set((st) => ({ snacks: st.snacks.map((s) => (s.id === id ? { ...s, leaving: true } : s)) }));
    window.setTimeout(() => get().remove(id), LEAVE_MS);
  },
  remove: (id) => set((st) => ({ snacks: st.snacks.filter((s) => s.id !== id) })),
}));

/** Fire-and-forget snackbar — safe to call from anywhere client-side. */
export const snack = (s: Omit<Snack, "id" | "leaving">) => useSnacks.getState().push(s);

export function SnackbarHost() {
  const snacks = useSnacks((s) => s.snacks);
  const dismiss = useSnacks((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-5 bottom-5 z-[80] flex w-[min(384px,calc(100vw-40px))] flex-col items-end gap-3"
    >
      {snacks.map((s) => (
        <div
          key={s.id}
          role="status"
          className={cn(
            "pointer-events-auto flex w-full items-start gap-3 rounded-2xl border bg-white p-4 shadow-[0_18px_44px_-16px_rgba(15,23,42,0.28)]",
            s.leaving ? "animate-snack-out" : "animate-snack-in"
          )}
        >
          <span
            className={cn(
              "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              s.tone === "success"
                ? "bg-emerald-50 text-emerald-600"
                : s.tone === "error"
                  ? "bg-rose-50 text-rose-600"
                  : s.tone === "warning"
                    ? "bg-amber-50 text-amber-600"
                    : "bg-blue-50"
            )}
          >
            {s.tone === "success" ? (
              <IcCheck size={17} />
            ) : s.tone === "error" ? (
              <IcDangerCircle size={17} />
            ) : s.tone === "warning" ? (
              <IcDangerTriangle size={17} />
            ) : (
              <AgentBuddyInline size={22} />
            )}
          </span>

          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] leading-5 font-bold text-slate-900">{s.title}</p>
            {s.description && (
              <p className="mt-0.5 text-[12.5px] leading-snug text-slate-500">{s.description}</p>
            )}
            {s.actionLabel && s.onAction && (
              <button
                onClick={() => {
                  s.onAction?.();
                  dismiss(s.id);
                }}
                className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 transition-colors duration-300 hover:bg-blue-100"
              >
                {s.actionLabel}
                <span aria-hidden>→</span>
              </button>
            )}
          </div>

          <button
            onClick={() => dismiss(s.id)}
            aria-label="Dismiss"
            className="-mt-0.5 -mr-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-300 transition-colors duration-300 hover:bg-slate-50 hover:text-slate-500"
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
