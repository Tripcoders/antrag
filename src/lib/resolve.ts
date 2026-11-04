"use client";

import { requestUnblock } from "./unblock";
import { WORK_STEPS } from "./grant-data";
import { useGrant, type Agent } from "./sim-store";
import { snack } from "@/components/grant/snackbar";

/**
 * The one confirm pipeline shared by the agent drawer, the agent cards and
 * the quarantine board. Every human decision goes to /api/unblock first —
 * only when the server confirms does the agent resume, the unblock land in
 * the traceable log, the card pulse and the snackbar report it with a
 * link straight back to the agent now working again.
 *
 * Returns true when the server confirmed the action, false otherwise
 * (the error snackbar is already handled here).
 */
async function linkBackToAgent(id: number) {
  const s = useGrant.getState();
  s.setFilter("all"); // the agent just left quarantine — show it among all cards
  s.setView("agents");
  s.pulseAgent(id);
}

export async function confirmAnswer(a: Agent, answer: string): Promise<boolean> {
  try {
    const data = await requestUnblock({ action: "answer", agentId: a.id, answer, step: a.step });
    const g = useGrant.getState();
    g.submitAnswer(a.id, answer);
    g.logUnblock({
      by: "you",
      agentId: a.id,
      funder: a.funder,
      what: `Answered “${answer}”`,
      unblocked: data.agent?.stepName ?? WORK_STEPS[a.step - 1]?.name ?? "drafting",
    });
    g.pulseAgent(a.id);
    snack({
      tone: "agent",
      title: "Confirmed — agent unblocked",
      description: `${a.funder} · resumed at “${data.agent?.stepName ?? "drafting"}”.`,
      actionLabel: "View agent",
      onAction: () => linkBackToAgent(a.id),
    });
    return true;
  } catch {
    snack({
      tone: "error",
      title: "Could not confirm",
      description: "The agent is still waiting — please try again.",
    });
    return false;
  }
}

export async function confirmRetry(a: Agent): Promise<boolean> {
  try {
    const data = await requestUnblock({ action: "retry", agentId: a.id, step: a.step });
    const g = useGrant.getState();
    g.retry(a.id);
    g.logUnblock({
      by: "you",
      agentId: a.id,
      funder: a.funder,
      what: "Retried attachment as PDF/A",
      unblocked: data.agent?.stepName ?? WORK_STEPS[a.step - 1]?.name ?? "drafting",
    });
    g.pulseAgent(a.id);
    snack({
      tone: "agent",
      title: "Confirmed — agent unblocked",
      description: `${a.funder} · retried the upload — now ${data.agent?.stepName ?? "drafting again"}.`,
      actionLabel: "View agent",
      onAction: () => linkBackToAgent(a.id),
    });
    return true;
  } catch {
    snack({
      tone: "error",
      title: "Could not retry",
      description: "The action was not completed — please try again.",
    });
    return false;
  }
}
