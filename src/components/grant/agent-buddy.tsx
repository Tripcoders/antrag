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
  /** Holds up the caution placard (used when the agent is asking you something). */
  holdSign?: boolean;
  className?: string;
}

/**
 * The caution placard the buddy holds up while it is waiting on you —
 * a small hand-held warning sign with a slow, gentle sway. Pure flare:
 * it makes "the agent has a question" readable from across the room.
 */
function CautionSign({ size }: { size: number }) {
  const h = Math.max(24, Math.round(size * 0.82));
  const w = Math.round(h * 0.7);
  return (
    <span
      aria-hidden
      className="buddy-caution absolute -right-2.5 bottom-0 z-10"
      style={{ width: w, height: h }}
    >
      <svg
        viewBox="0 0 28 40"
        width="100%"
        height="100%"
        fill="none"
        className="drop-shadow-[0_3px_7px_rgba(245,158,11,0.38)]"
      >
        {/* the stick it is held by */}
        <rect x="12.6" y="19" width="2.8" height="20" rx="1.4" fill="#B6C0CD" />
        {/* the placard — amber warning triangle with a quiet "!" */}
        <path
          d="M14 3.4 L24.4 20 H3.6 Z"
          fill="#FCD34D"
          stroke="#F59E0B"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="12.9" y="9.6" width="2.2" height="5.8" rx="1.1" fill="#92400E" />
        <circle cx="14" cy="17.7" r="1.35" fill="#92400E" />
      </svg>
    </span>
  );
}

export function AgentBuddy({ size, mood = "idle", seed = 1, float = true, holdSign = false, className }: AgentBuddyProps) {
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
      {/* When the buddy needs you, it quietly holds up a question card —
          and in the drawer, where it talks to you, a full caution sign. */}
      {mood === "asking" && holdSign && size >= 38 && <CautionSign size={size} />}
      {mood === "asking" && !holdSign && size >= 36 && (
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
