"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AgentState,
  DOCS,
  DocDef,
  DocStatus,
  DONE_TEXT,
  POOL,
  PORTAL_ERROR,
  QUESTIONS,
  SortId,
  WORK_STEPS,
  WORKSPACES,
} from "./grant-data";
import { snack } from "@/components/grant/snackbar";

export interface Agent {
  id: number;
  funder: string;
  program: string;
  amount: number;
  initials: string;
  docs: number;
  state: AgentState;
  step: number; // 1..7 — highest step reached
  progress: number; // 0..100
  speed: number; // % gained per tick (drafting)
  question?: number; // index into QUESTIONS
  answer?: string; // chosen suggestion or free text
  /** When the agent paused itself (needs/blocked) — drives the "held for" stamp in quarantine. */
  pausedAt?: number;
  scripted?: { type: "question"; q: number; at: number } | { type: "error"; at: number };
  fired?: boolean;
}

export interface FeedEvent {
  id: number;
  kind: "step" | "finished" | "blocked" | "doc" | "auto";
  funder: string;
  text: string;
  /** For "step" events — which of the WORK_STEPS the agent entered (1-based). */
  step?: number;
}

/** One traceable unblock — a decision (yours or the autopilot's) and what it freed. */
export interface UnblockEntry {
  id: string;
  at: string; // ISO timestamp
  by: "you" | "autopilot";
  agentId?: number;
  funder: string;
  /** What the decision was — "Answered “Youth aged 12–18”". */
  what: string;
  /** What it unblocked — the work step or document that can proceed now. */
  unblocked: string;
}

export type View = "strategy" | "agents";
export type CardFilter = "all" | "needs" | "blocked" | "drafting" | "complete";
export type CardsMode = "cards" | "matrix";

interface GrantStore {
  view: View;
  selectedStrategy: string;
  workspaceId: string;
  sort: SortId;
  /**
   * Autopilot — when on, agents self-resolve routine blockers with the
   * suggested answer instead of waiting for a human. Every auto-unblock
   * lands in the unblock log, so you can always trace what happened.
   */
  autopilot: boolean;
  launched: boolean;
  tick: number;
  agents: Agent[];
  feed: FeedEvent[];
  docs: DocDef[];
  /** Newest-first trace of everything that has been unblocked, and by whom. */
  unblocks: UnblockEntry[];
  /** The agent card that should flash — set when you follow a snackbar link. */
  highlightAgentId: number | null;
  filter: CardFilter;
  mode: CardsMode;
  openAgentId: number | null;

  setView: (v: View) => void;
  selectStrategy: (id: string) => void;
  launch: (id: string) => void;
  setWorkspace: (id: string) => void;
  setSort: (s: SortId) => void;
  setAutopilot: () => void;
  setFilter: (f: CardFilter) => void;
  setMode: (m: CardsMode) => void;
  openAgent: (id: number | null) => void;
  submitAnswer: (id: number, answer: string) => void;
  retry: (id: number) => void;
  /** Record a completed, API-confirmed unblock in the traceable log. */
  logUnblock: (e: Omit<UnblockEntry, "id" | "at">) => void;
  /** Flash an agent card and let a snackbar link take you to it. */
  pulseAgent: (id: number) => void;
  /** A file was chosen on disk and "uploaded" — staged until the human confirms. */
  stageDoc: (id: string, file: { name: string; size: number }) => void;
  /** The human confirmed the document — it is now verified for every agent. */
  verifyDoc: (id: string) => void;
}

let feedId = 0;
let unblockSeq = 0;
let pulseTimer: ReturnType<typeof setTimeout> | null = null;

const nextUnblockId = () => `u${Date.now().toString(36)}-${(unblockSeq++).toString(36)}`;

const stepFor = (progress: number) => {
  let s = 1;
  for (let i = 0; i < WORK_STEPS.length; i++) {
    if (progress >= WORK_STEPS[i].base) s = i + 1;
  }
  return s;
};

// Deterministic PRNG so a run has the same rhythm once started (mulberry32)
const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const buildAgents = (seed: number): Agent[] => {
  const rand = rng(seed);
  return POOL.map((p, i) => ({
    id: i + 1,
    funder: p.funder,
    program: p.program,
    amount: p.amount,
    initials: p.initials,
    docs: p.docs,
    state: "drafting" as AgentState,
    step: 1,
    progress: 4 + rand() * 2,
    speed: 1.5 + rand() * 1.7,
    question: p.scripted?.type === "question" ? p.scripted.q : undefined,
    scripted: p.scripted,
  }));
};

export const useGrant = create<GrantStore>()(
  persist(
    (set, get) => ({
      view: "strategy",
      selectedStrategy: "anchor",
      workspaceId: WORKSPACES[0].id,
      sort: "priority",
      autopilot: false,
      launched: false,
      tick: 0,
      agents: [],
      feed: [],
      docs: DOCS,
      unblocks: [],
      highlightAgentId: null,
      filter: "all",
      mode: "cards",
      openAgentId: null,

      setView: (view) => set({ view }),

      selectStrategy: (selectedStrategy) => set({ selectedStrategy }),

      launch: (id) => {
        const state = get();
        if (state.launched) {
          set({ view: "agents", selectedStrategy: id });
          return;
        }
        set((s) => ({
          view: "agents",
          selectedStrategy: id,
          launched: true,
          agents: buildAgents(20260101 + s.tick),
        }));
        startTicker();
      },

      setWorkspace: (workspaceId) => set({ workspaceId }),
      setSort: (sort) => set({ sort }),

      setAutopilot: () => {
        const on = !get().autopilot;
        const s = get();
        if (!on) {
          set({ autopilot: false });
          return;
        }

        // Switching on: everyone waiting gets self-resolved right away —
        // with the suggested answer — and every unblock lands in the log.
        const now = new Date().toISOString();
        const entries: UnblockEntry[] = [];
        const events: FeedEvent[] = [];
        let resolved = 0;

        const agents = s.agents.map((a) => {
          if (!a.fired || (a.state !== "needs" && a.state !== "blocked")) return a;
          resolved++;
          const unblocked = WORK_STEPS[a.step - 1]?.name ?? "drafting";
          if (a.state === "needs") {
            const answer = QUESTIONS[a.question ?? 0].suggestions[0];
            entries.push({
              id: nextUnblockId(),
              at: now,
              by: "autopilot",
              agentId: a.id,
              funder: a.funder,
              what: `Answered “${answer}”`,
              unblocked,
            });
            return {
              ...a,
              state: "drafting" as AgentState,
              answer,
              progress: Math.max(a.progress, WORK_STEPS[a.step - 1]?.base ?? a.progress),
            };
          }
          entries.push({
            id: nextUnblockId(),
            at: now,
            by: "autopilot",
            agentId: a.id,
            funder: a.funder,
            what: "Retried attachment as PDF/A",
            unblocked,
          });
          return { ...a, state: "drafting" as AgentState };
        });

        if (resolved > 0) {
          events.push({
            id: ++feedId,
            kind: "auto" as const,
            funder: "",
            text: `Autopilot resolved ${resolved} waiting agent${resolved === 1 ? "" : "s"}`,
          });
        }

        set({
          autopilot: true,
          agents,
          feed: [...events, ...s.feed].slice(0, 8),
          unblocks: [...entries, ...s.unblocks].slice(0, 30),
        });
      },

      setFilter: (filter) => set({ filter }),
      setMode: (mode) => set({ mode }),
      openAgent: (openAgentId) => set({ openAgentId }),

      submitAnswer: (id, answer) => {
        set((s) => ({
          agents: s.agents.map((a) =>
            a.id === id
              ? { ...a, state: "drafting" as AgentState, answer, progress: Math.max(a.progress, WORK_STEPS[a.step - 1]?.base ?? a.progress) }
              : a
          ),
        }));
        const a = get().agents.find((x) => x.id === id);
        if (a)
          set((s) => ({
            feed: [
              {
                id: ++feedId,
                kind: "step" as const,
                funder: a.funder,
                text: `moved on to ${WORK_STEPS[a.step - 1].name}`,
                step: a.step,
              },
              ...s.feed,
            ].slice(0, 8),
          }));
      },

      retry: (id) => {
        set((s) => ({
          agents: s.agents.map((a) =>
            a.id === id ? { ...a, state: "drafting" as AgentState } : a
          ),
        }));
        const a = get().agents.find((x) => x.id === id);
        if (a)
          set((s) => ({
            feed: [
              {
                id: ++feedId,
                kind: "step" as const,
                funder: a.funder,
                text: `moved on to ${WORK_STEPS[a.step - 1].name}`,
                step: a.step,
              },
              ...s.feed,
            ].slice(0, 8),
          }));
      },

      stageDoc: (id, file) => {
        set((s) => ({
          docs: s.docs.map((d) =>
            d.id === id
              ? { ...d, file: { name: file.name, size: file.size, at: new Date().toISOString() } }
              : d
          ),
        }));
      },

      logUnblock: (e) =>
        set((s) => ({
          unblocks: [{ ...e, id: nextUnblockId(), at: new Date().toISOString() }, ...s.unblocks].slice(0, 30),
        })),

      pulseAgent: (id) => {
        if (pulseTimer) clearTimeout(pulseTimer);
        set({ highlightAgentId: id });
        pulseTimer = setTimeout(() => {
          pulseTimer = null;
          if (useGrant.getState().highlightAgentId === id) {
            useGrant.setState({ highlightAgentId: null });
          }
        }, 3200);
      },

      verifyDoc: (id) => {
        const doc = get().docs.find((d) => d.id === id);
        if (!doc || doc.status === "verified") return;
        set((s) => ({
          docs: s.docs.map((d) =>
            d.id === id
              ? { ...d, status: "verified" as DocStatus, verifiedAt: new Date().toISOString() }
              : d
          ),
          feed: [
            {
              id: ++feedId,
              kind: "doc" as const,
              funder: "",
              text: `${doc.name} verified — all agents can use it now`,
            },
            ...s.feed,
          ].slice(0, 8),
        }));
      },
    }),
    {
      name: "antragplus-grant-v1",
      // Only what a human decided is worth syncing across sessions — the
      // simulation itself is ephemeral by design, but the unblock trace and
      // the documents survive a refresh.
      partialize: (s) => ({ docs: s.docs, workspaceId: s.workspaceId, unblocks: s.unblocks }),
    }
  )
);

// ─── Simulation ticker ──────────────────────────────────────────────────────

let tickerStarted = false;

export function startTicker() {
  if (tickerStarted) return;
  tickerStarted = true;
  setInterval(() => {
    const s = useGrant.getState();
    if (!s.launched) return;
    if (s.agents.every((a) => a.state === "complete")) return;

    const events: FeedEvent[] = [];
    const autoUnblocks: UnblockEntry[] = [];

    const agents = s.agents.map((a) => {
      // Autopilot: a waiting agent is resolved on the tick AFTER it fired,
      // so the pause is visible for a beat before the agent moves on.
      if (s.autopilot && a.fired && (a.state === "needs" || a.state === "blocked")) {
        const unblocked = WORK_STEPS[a.step - 1]?.name ?? "drafting";
        if (a.state === "needs") {
          const answer = QUESTIONS[a.question ?? 0].suggestions[0];
          events.push({
            id: ++feedId,
            kind: "auto",
            funder: a.funder,
            text: `answered “${answer}” — drafting again`,
          });
          autoUnblocks.push({
            id: nextUnblockId(),
            at: new Date().toISOString(),
            by: "autopilot",
            agentId: a.id,
            funder: a.funder,
            what: `Answered “${answer}”`,
            unblocked,
          });
          return {
            ...a,
            state: "drafting" as AgentState,
            answer,
            progress: Math.max(a.progress, WORK_STEPS[a.step - 1]?.base ?? a.progress),
          };
        }
        events.push({
          id: ++feedId,
          kind: "auto",
          funder: a.funder,
          text: "retried the upload as PDF/A — drafting again",
        });
        autoUnblocks.push({
          id: nextUnblockId(),
          at: new Date().toISOString(),
          by: "autopilot",
          agentId: a.id,
          funder: a.funder,
          what: "Retried attachment as PDF/A",
          unblocked,
        });
        return { ...a, state: "drafting" as AgentState };
      }

      if (a.state !== "drafting") return a;
      let progress = Math.min(100, a.progress + a.speed);
      const scripted = a.scripted;
      if (scripted && !a.fired && progress >= scripted.at) {
        if (scripted.type === "question") {
          return {
            ...a,
            progress: scripted.at,
            state: "needs" as AgentState,
            fired: true,
            pausedAt: Date.now(),
          };
        }
        return {
          ...a,
          progress: scripted.at,
          state: "blocked" as AgentState,
          fired: true,
          pausedAt: Date.now(),
        };
      }
      const step = stepFor(progress);
      if (step > a.step) {
        events.push({
          id: ++feedId,
          kind: "step",
          funder: a.funder,
          text: `moved on to ${WORK_STEPS[step - 1].name}`,
          step,
        });
      }
      if (progress >= 100) {
        events.push({
          id: ++feedId,
          kind: "finished",
          funder: a.funder,
          text: "finished the application",
        });
        return { ...a, progress: 100, step: WORK_STEPS.length, state: "complete" as AgentState };
      }
      return { ...a, progress, step };
    });

    useGrant.setState({
      agents,
      tick: s.tick + 1,
      feed: [...events.reverse(), ...s.feed].slice(0, 8),
      ...(autoUnblocks.length
        ? { unblocks: [...autoUnblocks, ...s.unblocks].slice(0, 30) }
        : {}),
    });

    /*
     * Quarantine notifications — the moment an agent pauses itself, you
     * hear about it: what is held, why, and a click straight into the
     * quarantine board. Skipped while autopilot is on, because then the
     * agents resolve their own pauses on the next tick.
     */
    if (!s.autopilot) {
      const wasFired = new Set(s.agents.filter((o) => o.fired).map((o) => o.id));
      const newlyPaused = agents.filter(
        (a) => a.fired && (a.state === "needs" || a.state === "blocked") && !wasFired.has(a.id)
      );
      for (const p of newlyPaused) {
        const stepName = WORK_STEPS[p.step - 1]?.name ?? "drafting";
        const goQuarantine = () => {
          const st = useGrant.getState();
          st.setFilter("blocked");
          st.setView("agents");
          st.pulseAgent(p.id);
        };
        if (p.state === "needs") {
          const q = QUESTIONS[p.question ?? 0];
          snack({
            tone: "warning",
            title: "Agent paused — it needs you",
            description: `${p.funder} is held at “${stepName}” · ${q.topic}. Answer to release it back to drafting.`,
            actionLabel: "Open quarantine",
            onAction: goQuarantine,
          });
        } else {
          snack({
            tone: "warning",
            title: "Agent paused — retry needed",
            description: `${p.funder} is held at “${stepName}” · the portal rejected the attachment. Retry as PDF/A to release it.`,
            actionLabel: "Open quarantine",
            onAction: goQuarantine,
          });
        }
      }
    }
  }, 1600);
}

// ─── Derived helpers ────────────────────────────────────────────────────────

export const agentStatusText = (a: Agent): string => {
  switch (a.state) {
    case "drafting":
      return `Step ${a.step} of ${WORK_STEPS.length} · ${WORK_STEPS[a.step - 1].name}`;
    case "needs":
      return QUESTIONS[a.question ?? 0].text;
    case "blocked":
      return PORTAL_ERROR;
    case "complete":
      return DONE_TEXT;
  }
};

export const countsOf = (agents: Agent[]) => ({
  total: agents.length,
  needs: agents.filter((a) => a.state === "needs").length,
  blocked: agents.filter((a) => a.state === "blocked").length,
  drafting: agents.filter((a) => a.state === "drafting").length,
  complete: agents.filter((a) => a.state === "complete").length,
});
