import { NextResponse } from "next/server";

/**
 * GET /api/funder?q=<funder name> — real funder intelligence from the free
 * Wikipedia REST API (no key). Tries the German Wikipedia first (our funders
 * are German institutions), then English. Cached server-side for a day.
 * Returns { live: false } quietly when nothing sensible is found.
 */
export const revalidate = 86400;

/** Funder display name → best Wikipedia article title. */
const WIKI_TITLES: Record<string, string> = {
  "Aktion Mensch": "Aktion Mensch",
  "EU Horizon Europe": "Horizon Europe",
  "Stiftung Wohlfahrtspflege": "Stiftung Wohlfahrtspflege",
  BMBF: "Bundesministerium für Bildung und Forschung",
  "Deutsche Postcode Lotterie": "Deutsche Postcode Lotterie",
  "EU ESF Plus": "Europäischer Sozialfonds",
  "Bertelsmann Stiftung": "Bertelsmann Stiftung",
  "Heidehof Stiftung": "Heidehof Stiftung",
  "Erasmus+": "Erasmus+",
  "Software AG Stiftung": "Software-AG-Stiftung",
  GlücksSpirale: "GlücksSpirale",
  "Deutsche Fernsehlotterie": "Deutsche Fernsehlotterie",
  "Joachim Herz Stiftung": "Joachim Herz Stiftung",
  BMFSFJ: "Bundesministerium für Familie, Senioren, Frauen und Jugend",
  "Robert Bosch Stiftung": "Robert Bosch Stiftung",
  "Stiftung Mercator": "Stiftung Mercator",
  "Senatsverwaltung Berlin": "Senatsverwaltung für Bildung, Jugend und Familie",
  "Volkswagen Stiftung": "VolkswagenStiftung",
  "Deutsche Bundesstiftung Umwelt": "Deutsche Bundesstiftung Umwelt",
  "Deutsche Stiftung für Engagement": "Deutsche Stiftung für Engagement und Ehrenamt",
};

interface WikiSummary {
  title?: string;
  extract?: string;
  thumbnail?: string | null;
  url?: string | null;
}

async function fromWiki(lang: string, title: string): Promise<WikiSummary | null> {
  try {
    const res = await fetch(
      `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        title.replace(/ /g, "_")
      )}`,
      {
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(6000),
        headers: {
          accept: "application/json",
          // Wikipedia REST politely requires an identifying User-Agent.
          "user-agent": "antragplus-grant-orchestrator/1.0 (demo; contact: demo@antragplus.example)",
        },
      }
    );
    if (!res.ok) return null;
    const j = await res.json();
    if (j.type !== "standard" || !j.extract) return null;
    return {
      title: j.title,
      extract: j.extract,
      thumbnail: j.thumbnail?.source ?? null,
      url: j.content_urls?.desktop?.page ?? null,
    };
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ live: false }, { status: 400 });

  const title = WIKI_TITLES[q] ?? q;
  const de = await fromWiki("de", title);
  if (de) return NextResponse.json({ live: true, source: "Wikipedia", ...de });

  const en = await fromWiki("en", title);
  if (en) return NextResponse.json({ live: true, source: "Wikipedia", ...en });

  return NextResponse.json({ live: false, source: "Wikipedia" });
}
