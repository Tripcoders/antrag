import { NextResponse } from "next/server";

/**
 * GET /api/rates — live ECB reference rates via the free frankfurter.dev API
 * (no key, no limit). Cached server-side for 30 minutes; if the network is
 * unavailable we fall back to built-in reference rates so the UI never breaks.
 */
export const revalidate = 1800;

const FALLBACK_RATES = { USD: 1.1179, GBP: 0.83358, CHF: 0.9166 };

export async function GET() {
  try {
    const res = await fetch(
      "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD,GBP,CHF",
      {
        next: { revalidate: 1800 },
        signal: AbortSignal.timeout(5000),
        headers: {
          accept: "application/json",
          "user-agent": "antragplus-grant-orchestrator/1.0 (demo; contact: demo@antragplus.example)",
        },
      }
    );
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    const data = await res.json();
    const rates = {
      USD: Number(data.rates?.USD),
      GBP: Number(data.rates?.GBP),
      CHF: Number(data.rates?.CHF),
    };
    if (!rates.USD || !rates.GBP || !rates.CHF) throw new Error("malformed payload");
    return NextResponse.json({
      live: true,
      source: "European Central Bank · frankfurter.dev",
      date: data.date,
      rates,
    });
  } catch {
    return NextResponse.json({
      live: false,
      source: "Built-in reference rates",
      date: null,
      rates: FALLBACK_RATES,
    });
  }
}
