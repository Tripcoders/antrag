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
  scripted?: { type: "question"; q: number; at: number } | { type: "error"; at: number };
  fired?: boolean;
}

export interface FeedEvent {
  id: number;
  kind: "step" | "finished" | "blocked" | "doc";
  funder: string;
  text: string;
  /** For "step" events — which of the WORK_STEPS the agent entered (1-based). */
  step?: number;
}

export type View = "strategy" | "agents";
export type CardFilter = "all" | "needs" | "drafting" | "complete";
export type CardsMode = "cards" | "matrix";

interface GrantStore {
  view: View;
  selectedStrategy: string;
  workspaceId: string;
  sort: SortId;
  demoBlocker: boolean;
  launched: boolean;
  tick: number;
  agents: Agent[];
  feed: FeedEvent[];
  docs: DocDef[];
  filter: CardFilter;
  mode: CardsMode;
  openAgentId: number | null;

  setView: (v: View) => void;
  selectStrategy: (id: string) => void;
  launch: (id: string) => void;
  setWorkspace: (id: string) => void;
  setSort: (s: SortId) => void;
  toggleBlocker: () => void;
  setFilter: (f: CardFilter) => void;
  setMode: (m: CardsMode) => void;
  openAgent: (id: number | null) => void;
  submitAnswer: (id: number, answer: string) => void;
  retry: (id: number) => void;
  /** A file was chosen on disk and "uploaded" — staged until the human confirms. */
  stageDoc: (id: string, file: { name: string; size: number }) => void;
  /** The human confirmed the document — it is now verified for every agent. */
  verifyDoc: (id: string) => void;
}

let feedId = 0;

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
      demoBlocker: false,
      launched: false,
      tick: 0,
      agents: [],
      feed: [],
      docs: DOCS,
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

      toggleBlocker: () => {
        const on = !get().demoBlocker;
        set((s) => ({
          demoBlocker: on,
          feed: on
            ? [
                {
                  id: ++feedId,
                  kind: "blocked" as const,
                  funder: "",
                  text: "All agents paused: Gesamtfinanzierungsplan 2026 is missing",
                },
                ...s.feed,
              ].slice(0, 8)
            : // Unblock: drop the stale pause notice so the feed stays truthful
              s.feed.filter((e) => e.kind !== "blocked"),
        }));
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
      // simulation itself is ephemeral by design.
      partialize: (s) => ({ docs: s.docs, workspaceId: s.workspaceId }),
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
    if (!s.launched || s.demoBlocker) return;
    if (s.agents.every((a) => a.state === "complete")) return;

    const events: FeedEvent[] = [];

    const agents = s.agents.map((a) => {
      if (a.state !== "drafting") return a;
      let progress = Math.min(100, a.progress + a.speed);
      const scripted = a.scripted;
      if (scripted && !a.fired && progress >= scripted.at) {
        if (scripted.type === "question") {
          return { ...a, progress: scripted.at, state: "needs" as AgentState, fired: true };
        }
        return { ...a, progress: scripted.at, state: "blocked" as AgentState, fired: true };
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

    useGrant.setState({ agents, tick: s.tick + 1, feed: [...events.reverse(), ...s.feed].slice(0, 8) });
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
