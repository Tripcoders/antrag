import { DOCS, POOL, STRATEGIES, WORKSPACES } from "./grant-data";
import type { Agent } from "./sim-store";

/**
 * What the server hands over when the human launches the agents.
 *
 * The client asks POST /api/launch for the full working set — every funder
 * application the agents are about to draft — and only hydrates the store
 * once the response lands. Building it here (shared by the route handler
 * and the store) keeps the API and the client in agreement on shape.
 */

export interface LaunchPayload {
  ok: boolean;
  strategy: string;
  strategyTitle: string;
  /** Server stamp — the moment the funder data was fetched. */
  fetchedAt: string;
  /** How many funder portals were queried for the launch. */
  fundersChecked: number;
  documents: number;
  workspaces: number;
  agents: Agent[];
}

// Deterministic PRNG so a run has the same rhythm once started (mulberry32)
const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const buildAgents = (seed: number): Agent[] => {
  const rand = rng(seed);
  return POOL.map((p, i) => ({
    id: i + 1,
    funder: p.funder,
    program: p.program,
    amount: p.amount,
    initials: p.initials,
    docs: p.docs,
    closesIn: p.closesIn,
    state: "drafting" as Agent["state"],
    step: 1,
    progress: 4 + rand() * 2,
    speed: 1.5 + rand() * 1.7,
    question: p.scripted?.type === "question" ? p.scripted.q : undefined,
    scripted: p.scripted,
  }));
};

export function buildLaunchPayload(strategyId: string, seed: number): LaunchPayload {
  const strategy = STRATEGIES.find((s) => s.id === strategyId) ?? STRATEGIES[0];
  return {
    ok: true,
    strategy: strategy.id,
    strategyTitle: strategy.title,
    fetchedAt: new Date().toISOString(),
    fundersChecked: POOL.length,
    documents: DOCS.length,
    workspaces: WORKSPACES.length,
    agents: buildAgents(seed),
  };
}
