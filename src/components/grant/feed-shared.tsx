"use client";

import type { ReactNode } from "react";
import {
  IcBookDuotone,
  IcCalculatorDuotone,
  IcFileCheckDuotone,
  IcMagnetWaveDuotone,
  IcMagicStickDuotone,
  IcNotebookDuotone,
  IcPauseCircleDuotone,
  IcPenNewSquareDuotone,
  IcRocketDuotone,
  IcShieldCheckDuotone,
  IcVerifiedCheckDuotone,
} from "@/components/icons/solar";
import type { FeedEvent } from "@/lib/sim-store";

/**
 * Shared voice of the agent feed — one place that knows which thick-outline
 * duotone icon, chip colour and message markup each feed event wears. The
 * rotating card on the agents view and the full activity overview both
 * speak this language, so live updates and the archive always match.
 */

/** Every work step gets its own creative glyph. */
export const STEP_ICONS = [
  IcBookDuotone, // 1 · Reading the Förderrichtlinie
  IcMagnetWaveDuotone, // 2 · Matching your project
  IcPenNewSquareDuotone, // 3 · Drafting Ausgangslage & Bedarf
  IcNotebookDuotone, // 4 · Writing Zielgruppe & Maßnahmen
  IcCalculatorDuotone, // 5 · Building the Kostenplan
  IcShieldCheckDuotone, // 6 · Compliance check
  IcMagicStickDuotone, // 7 · Final polish
] as const;

/** Chip colour per event kind — a quiet tinted disc behind the glyph. */
export const feedChipCls = (kind: FeedEvent["kind"]): string => {
  switch (kind) {
    case "blocked":
      return "bg-rose-50 text-rose-500";
    case "finished":
      return "bg-emerald-50 text-emerald-600";
    case "doc":
      return "bg-teal-50 text-teal-600";
    default:
      return "bg-blue-50 text-blue-600";
  }
};

/** The duotone glyph for an event. Steps are 1-based into WORK_STEPS. */
export function FeedIcon({ e, size = 16 }: { e: FeedEvent; size?: number }) {
  if (e.kind === "blocked") return <IcPauseCircleDuotone size={size + 1} />;
  if (e.kind === "finished") return <IcVerifiedCheckDuotone size={size + 1} />;
  if (e.kind === "doc") return <IcFileCheckDuotone size={size} />;
  if (e.kind === "auto") return <IcRocketDuotone size={size} />;
  const Step = e.kind === "step" ? (STEP_ICONS[(e.step ?? 1) - 1] ?? IcBookDuotone) : IcBookDuotone;
  return <Step size={size} />;
}

/** The message line for an event — funder bold, action in its kind's hue. */
export function feedMessage(e: FeedEvent): ReactNode {
  switch (e.kind) {
    case "blocked":
      return (
        <span>
          {e.funder && <span className="font-bold text-rose-900">{e.funder} </span>}
          <span className="font-medium text-rose-900/90">{e.text}</span>
        </span>
      );
    case "doc":
      return <span className="font-semibold text-teal-700">{e.text}</span>;
    case "auto":
      return (
        <span>
          {e.funder && <span className="font-bold text-slate-900">{e.funder} </span>}
          <span className="font-medium text-blue-800/80">{e.text}</span>
        </span>
      );
    case "finished":
      return (
        <span>
          <span className="font-bold text-slate-900">{e.funder}</span> finished the application
        </span>
      );
    default:
      return (
        <span>
          <span className="font-bold text-slate-900">{e.funder}</span> moved on to{" "}
          <span className="font-semibold text-slate-800">
            {e.text.replace("moved on to ", "")}
          </span>
        </span>
      );
  }
}
