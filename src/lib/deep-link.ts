"use client";

import { useGrant, type Agent, type FeedEvent } from "./sim-store";

/**
 * The one deep link every "show me exactly where that happened" click
 * walks — the full flow, always the same four beats:
 *
 *   1. open the agents view (the exact tab in the header),
 *   2. land on the agent's own filter tab, the segment the action lives on,
 *   3. pulse the exact card so the eye lands on the exact action,
 *   4. slide the sidebar drawer open with the details of that application.
 *
 * Used by the activity overview behind "See all", the waiting lists, the
 * unblock log and the plan activity — so every trace of an agent's work
 * leads back to the actionable itself.
 */

function goToAgent(agent: Agent) {
  const s = useGrant.getState();
  s.setView("agents");
  s.setFilter(agent.state); // the exact tab the action lives on
  s.pulseAgent(agent.id); // highlight the exact action
  s.openAgent(agent.id); // the details, in the sidebar drawer
}

/** From an activity line: follows the event to the agent that took it. */
export function openActionable(e: FeedEvent) {
  const s = useGrant.getState();
  s.setView("agents");
  const agent = e.agentId ? s.agents.find((a) => a.id === e.agentId) : undefined;
  if (agent) goToAgent(agent);
}

/** From a waiting list or the unblock log: straight to one agent. */
export function openAgentDeepLink(id: number) {
  const s = useGrant.getState();
  s.setView("agents");
  const agent = s.agents.find((a) => a.id === id);
  if (agent) goToAgent(agent);
}
