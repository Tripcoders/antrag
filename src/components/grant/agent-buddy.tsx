"use client";

import type { CSSProperties } from "react";

/**
 * AgentBuddy — the little writing agent, recreated from the official
 * mascot artwork (public/brand/agent*.png share one canvas, so every
 * expression is pixel-aligned).
 *
 * Animation philosophy: barely any. It breathes (2px over 6s), and it
 * blinks once every few seconds — a 180ms opacity cross-fade to a
 * pre-rendered closed-eyes frame. When it needs you it holds up a small
 * question card and the whole app waits until you answer.
 */

export type BuddyMood = "idle" | "working" | "asking" | "blocked" | "happy";

const SRC: Record<BuddyMood, string> = {
  idle: "/brand/agent.png",
  working: "/brand/agent.png",
  asking: "/brand/agent.png",
  blocked: "/brand/agent-worry.png",
  happy: "/brand/agent-happy.png",
};

/** Moods whose base frame has open eyes (and therefore may blink). */
const CAN_BLINK: Record<BuddyMood, boolean> = {
  idle: true,
  working: true,
  asking: true,
  blocked: false,
  happy: false,
};

const RATIO = 477 / 580; // height / width of the artwork canvas

interface AgentBuddyProps {
  /** Height of the little guy in px; width follows the artwork ratio. */
  size: number;
  mood?: BuddyMood;
  /** Varies the blink rhythm so a crowd of buddies never blinks in sync. */
  seed?: number;
  /** Gentle breathing bob. Off for the smallest avatars. */
  float?: boolean;
  className?: string;
}

export function AgentBuddy({ size, mood = "idle", seed = 1, float = true, className }: AgentBuddyProps) {
  const blinkEvery = 4.6 + ((seed * 7) % 5) * 0.65;
  const blinkDelay = ((seed * 1.618) % 4.2).toFixed(2);

  const frame = (
    <div
      aria-hidden
      className={`relative shrink-0 ${float ? "buddy-float" : ""} ${className ?? ""}`}
      style={{ width: size, height: Math.round(size * RATIO) }}
    >
      {/* Base frame — expression follows the mood */}
      { }
      <img
        src={SRC[mood]}
        alt=""
        draggable={false}
        className="absolute inset-0 h-full w-full select-none object-contain"
      />
      {/* Closed-eyes frame, invisible except for a beat every few seconds */}
      {CAN_BLINK[mood] && (
         
        <img
          src="/brand/agent-blink.png"
          alt=""
          draggable={false}
          className="buddy-blink absolute inset-0 h-full w-full select-none object-contain"
          style={
            {
              "--blink-every": `${blinkEvery.toFixed(2)}s`,
              "--blink-delay": `${blinkDelay}s`,
            } as CSSProperties
          }
        />
      )}
      {/* When the buddy needs you, it quietly holds up a question card */}
      {mood === "asking" && size >= 36 && (
        <span className="buddy-ask absolute -top-2 -right-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-[8px] border border-amber-200/90 bg-white text-[12px] font-bold text-amber-600 shadow-[0_3px_10px_-2px_rgba(245,158,11,0.35)]">
          ?
        </span>
      )}
    </div>
  );

  return frame;
}

/** Tiny inline mascot for text-size contexts (tabs, buttons, chips). */
export function AgentBuddyInline({ size = 16, className }: { size?: number; className?: string }) {
  return (
     
    <img
      src="/brand/agent.png"
      alt=""
      aria-hidden
      draggable={false}
      style={{ width: size, height: Math.round(size * RATIO) }}
      className={`inline-block select-none object-contain ${className ?? ""}`}
    />
  );
}
