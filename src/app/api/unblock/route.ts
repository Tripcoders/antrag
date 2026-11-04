import { NextResponse } from "next/server";
import { DOCS, POOL, WORK_STEPS } from "@/lib/grant-data";

/**
 * POST /api/unblock — the confirmation endpoint for every human decision.
 *
 * The client sends the action it just completed (answering an agent's
 * question, retrying a failed upload, verifying a document); the server
 * validates it against the shared data model and returns WHAT the action
 * unblocked, so the UI can confirm it, trace it in the unblock log and
 * deep-link straight to the agent that is working again.
 */

interface UnblockBody {
  action?: "answer" | "retry" | "verify-doc";
  agentId?: number;
  answer?: string;
  step?: number;
  docId?: string;
}

const bad = (error: string) => NextResponse.json({ ok: false, error }, { status: 400 });

export async function POST(req: Request) {
  let body: UnblockBody;
  try {
    body = (await req.json()) as UnblockBody;
  } catch {
    return bad("Request body must be valid JSON");
  }

  const at = new Date().toISOString();

  if (body.action === "answer" || body.action === "retry") {
    const id = Number(body.agentId);
    const pool = POOL[id - 1];
    if (!pool) return bad(`Unknown agent ${body.agentId}`);

    if (body.action === "answer") {
      const answer = typeof body.answer === "string" ? body.answer.trim() : "";
      if (!answer) return bad("An answer is required to unblock the agent");
    }

    // The agent resumes from the step it was paused at.
    const step = Math.min(WORK_STEPS.length, Math.max(1, Number(body.step) || 1));
    const stepName = WORK_STEPS[step - 1].name;

    return NextResponse.json({
      ok: true,
      at,
      action: body.action,
      agent: {
        id,
        funder: pool.funder,
        program: pool.program,
        amount: pool.amount,
        step,
        stepName,
      },
      answer: body.action === "answer" ? String(body.answer).trim() : undefined,
    });
  }

  if (body.action === "verify-doc") {
    const doc = DOCS.find((d) => d.id === body.docId);
    if (!doc) return bad(`Unknown document "${body.docId}"`);
    return NextResponse.json({
      ok: true,
      at,
      action: "verify-doc",
      doc: { id: doc.id, name: doc.name },
      // A verified document becomes usable by every running application.
      unblockedCount: POOL.length,
    });
  }

  return bad("Unknown action — expected answer, retry or verify-doc");
}
