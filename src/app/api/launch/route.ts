import { NextResponse } from "next/server";
import { buildLaunchPayload } from "@/lib/launch-data";

/**
 * POST /api/launch — the agents' data fetch.
 *
 * When the human presses "Launch agents" the client asks the server for
 * everything the agents are going to load: every funder application in the
 * pool, its programme, amount, documents and deadline. The server gathers
 * the payload (a short, honest beat — funders are being queried) and the
 * client only then hydrates the store and transitions to the agents view.
 */

interface LaunchBody {
  strategy?: string;
  seed?: number;
}

export async function POST(req: Request) {
  let body: LaunchBody = {};
  try {
    body = (await req.json()) as LaunchBody;
  } catch {
    // A missing body is fine — the default strategy applies.
  }

  const strategy = typeof body.strategy === "string" ? body.strategy : "anchor";
  const seed = Number.isFinite(Number(body.seed)) ? Number(body.seed) : 20260101;

  // The fetch beat: gathering every funder's live data takes a moment.
  await new Promise((r) => setTimeout(r, 850));

  try {
    return NextResponse.json(buildLaunchPayload(strategy, seed));
  } catch (error) {
    console.error("Launch API error:", error);
    return NextResponse.json(
      { ok: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
