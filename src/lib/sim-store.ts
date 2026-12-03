"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AgentState,
  DOCS,
  DocDef,
  DocStatus,
  DONE_TEXT,
  PORTAL_ERROR,
  QUESTIONS,
  SortId,
  WORK_STEPS,
  WORKSPACES,
} from "./grant-data";
import { buildAgents } from "./launch-data";

export interface Agent {
  id: number;
  funder: string;
  program: string;
  amount: number;
  initials: string;
  docs: number;
  /** Days from today until the funder portal closes for this application. */
  closesIn: number;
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
  /** When it happened — every feed line carries its own stamp. */
  at: number;
  /** For "step" events — which of the WORK_STEPS the agent entered (1-based). */
  step?: number;
  /** The agent that performed the action — the deep link to the actionable. */
  agentId?: number;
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
  /** True while POST /api/launch is fetching the agents' working set. */
  launching: boolean;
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
  /** Asks the server for the agents' data, hydrates, then opens the agents view. */
  launch: (id: string) => Promise<boolean>;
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
  /**
   * A document is verified — by the human who confirmed it, or by the
   * autopilot while the switch is on. Either way it is now trusted by
   * every agent, and the unblock log records who made the call.
   */
  verifyDoc: (id: string, by?: "you" | "autopilot") => void;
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

export const useGrant = create<GrantStore>()(
  persist(
    (set, get) => ({
      view: "strategy",
      selectedStrategy: "anchor",
      workspaceId: WORKSPACES[0].id,
      sort: "priority",
      autopilot: false,
      launched: false,
      launching: false,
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

      launch: async (id) => {
        const state = get();
        if (state.launched) {
          set({ view: "agents", selectedStrategy: id });
          return true;
        }
        set({ launching: true, selectedStrategy: id });
        try {
          const res = await fetch("/api/launch", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ strategy: id, seed: 20260101 + state.tick }),
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(`Launch failed (${res.status}): ${err.error || "Unknown error"}`);
          }
          const data = (await res.json()) as { agents: Agent[] };
          // One settling beat so the spinner is never merely a flash —
          // then the transition to the agents view happens on its own.
          await new Promise((r) => setTimeout(r, 350));
          if (get().launching) {
            set({
              agents: data.agents,
              launched: true,
              launching: false,
              view: "agents",
            });
            startTicker();
          }
          return true;
        } catch (error) {
          console.error("Launch error:", error);
          if (get().launching) set({ launching: false });
          return false;
        }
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
        // The paperwork goes too: documents the agents read from the file
        // (or files already staged) are cross-checked and verified, so
        // nothing waits on a routine confirmation either.
        const now = new Date().toISOString();
        const entries: UnblockEntry[] = [];
        const events: FeedEvent[] = [];
        let resolved = 0;
        let docsVerified = 0;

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

        const verifiedDocs = s.docs.map((d) => {
          if (d.status === "verified") return d;
          // "confirm" docs were read by the agents themselves; a staged
          // file is one the human already picked — both are routine checks
          // the autopilot can make against the registry data.
          if (d.status !== "confirm" && !d.file) return d;
          docsVerified++;
          entries.push({
            id: nextUnblockId(),
            at: now,
            by: "autopilot",
            funder: d.name,
            what: "Autopilot verified the document",
            unblocked: "All running agents",
          });
          return { ...d, status: "verified" as DocStatus, verifiedAt: now };
        });

        if (resolved > 0) {
          events.push({
            id: ++feedId,
            kind: "auto" as const,
            funder: "",
            text: `Autopilot resolved ${resolved} waiting agent${resolved === 1 ? "" : "s"}`,
            at: Date.now(),
          });
        }
        if (docsVerified > 0) {
          events.push({
            id: ++feedId,
            kind: "doc" as const,
            funder: "",
            text: `Autopilot verified ${docsVerified} document${docsVerified === 1 ? "" : "s"} — every agent can use them`,
            at: Date.now(),
          });
        }

        set({
          autopilot: true,
          agents,
          ...(docsVerified > 0 ? { docs: verifiedDocs } : {}),
          feed: [...events, ...s.feed].slice(0, 96),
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
                at: Date.now(),
                step: a.step,
                agentId: id,
              },
              ...s.feed,
            ].slice(0, 96),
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
                at: Date.now(),
                step: a.step,
                agentId: id,
              },
              ...s.feed,
            ].slice(0, 96),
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
        // Long enough that the highlight survives a slow route change or a
        // deep link from the activity page — the eye always lands on it.
        pulseTimer = setTimeout(() => {
          pulseTimer = null;
          if (useGrant.getState().highlightAgentId === id) {
            useGrant.setState({ highlightAgentId: null });
          }
        }, 6000);
      },

      verifyDoc: (id, by = "you") => {
        const doc = get().docs.find((d) => d.id === id);
        if (!doc || doc.status === "verified") return;
        const auto = by === "autopilot";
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
              text: auto
                ? `${doc.name} verified — Autopilot checked it for you`
                : `${doc.name} verified — all agents can use it now`,
              at: Date.now(),
            },
            ...s.feed,
          ].slice(0, 96),
          unblocks: [
            {
              id: nextUnblockId(),
              at: new Date().toISOString(),
              by: by,
              funder: doc.name,
              what: auto ? "Autopilot verified the document" : "Confirmed the document",
              unblocked: "All running agents",
            },
            ...s.unblocks,
          ].slice(0, 30),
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

    // Autopilot paperwork: any document that arrives (or still waits for a
    // confirm) while the switch is on is cross-checked and verified here,
    // one traced entry per document, same as every autopilot decision.
    let docs: typeof s.docs | null = null;
    if (s.autopilot) {
      let docsVerified = 0;
      docs = s.docs.map((d) => {
        if (d.status === "verified") return d;
        if (d.status !== "confirm" && !d.file) return d;
        docsVerified++;
        autoUnblocks.push({
          id: nextUnblockId(),
          at: new Date().toISOString(),
          by: "autopilot",
          funder: d.name,
          what: "Autopilot verified the document",
          unblocked: "All running agents",
        });
        return { ...d, status: "verified" as DocStatus, verifiedAt: new Date().toISOString() };
      });
      if (docsVerified > 0) {
        events.push({
          id: ++feedId,
          kind: "doc",
          funder: "",
          text: `Autopilot verified ${docsVerified} document${docsVerified === 1 ? "" : "s"} — every agent can use them`,
          at: Date.now(),
        });
      } else {
        docs = null;
      }
    }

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
            at: Date.now(),
            agentId: a.id,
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
          at: Date.now(),
          agentId: a.id,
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
        // The agent pauses itself — this lands in the live feed so the
        // quarantine flow is visible, but it never fires a popup: nothing
        // pops until the human takes an action.
        const stepName = WORK_STEPS[a.step - 1]?.name ?? "drafting";
        if (scripted.type === "question") {
          events.push({
            id: ++feedId,
            kind: "blocked" as const,
            funder: a.funder,
            text: `paused at “${stepName}” — needs your answer`,
            at: Date.now(),
            agentId: a.id,
          });
          return {
            ...a,
            progress: scripted.at,
            state: "needs" as AgentState,
            fired: true,
            pausedAt: Date.now(),
          };
        }
        events.push({
          id: ++feedId,
          kind: "blocked" as const,
          funder: a.funder,
          text: `paused at “${stepName}” — the portal rejected the attachment`,
          at: Date.now(),
          agentId: a.id,
        });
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
          at: Date.now(),
          step,
          agentId: a.id,
        });
      }
      if (progress >= 100) {
        events.push({
          id: ++feedId,
          kind: "finished",
          funder: a.funder,
          text: "finished the application",
          at: Date.now(),
          agentId: a.id,
        });
        return { ...a, progress: 100, step: WORK_STEPS.length, state: "complete" as AgentState };
      }
      return { ...a, progress, step };
    });

    useGrant.setState({
      agents,
      tick: s.tick + 1,
      feed: [...events.reverse(), ...s.feed].slice(0, 96),
      ...(docs ? { docs } : {}),
      ...(autoUnblocks.length
        ? { unblocks: [...autoUnblocks, ...s.unblocks].slice(0, 30) }
        : {}),
    });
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
