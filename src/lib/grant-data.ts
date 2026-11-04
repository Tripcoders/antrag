// ─── Static data for the antragplus grant-orchestration demo ────────────────

export const PROJECT_NAME = "Offene Werkstatt Neukölln 2026–2028";
export const TOTAL_BUDGET = 500000;

// ─── Workspaces (header dropdown) ───────────────────────────────────────────

export interface Workspace {
  id: string;
  name: string;
  initials: string;
  logo: string;
  members: number;
  projects: number;
  city: string;
}

export const WORKSPACES: Workspace[] = [
  {
    id: "jzn",
    name: "Jugendzentrum Neukölln e.V.",
    initials: "JN",
    logo: "/organizations/govone-solutions.svg",
    members: 14,
    projects: 3,
    city: "Berlin",
  },
  {
    id: "tafel",
    name: "Tafel Leipzig e.V.",
    initials: "TL",
    logo: "/organizations/germany.svg",
    members: 26,
    projects: 5,
    city: "Leipzig",
  },
  {
    id: "bruecke",
    name: "Bildungsbrücke Ruhr gGmbH",
    initials: "BR",
    logo: "/organizations/que-pinta.svg",
    members: 9,
    projects: 2,
    city: "Essen",
  },
];

export const workspaceSubtitle = (w: Workspace) =>
  `${w.members} members · ${w.projects} funded projects · ${w.city}`;

// ─── Agent list sorting (agents view dropdown) ─────────────────────────────

export type SortId = "priority" | "amount" | "progress" | "name";

export const SORTS: { id: SortId; label: string; hint: string }[] = [
  { id: "priority", label: "Priority", hint: "Needs you first" },
  { id: "amount", label: "Requested amount", hint: "Highest first" },
  { id: "progress", label: "Progress", hint: "Furthest along first" },
  { id: "name", label: "Funder name", hint: "Alphabetical, A to Z" },
];

// ─── Strategy view ──────────────────────────────────────────────────────────

export interface StrategyFunder {
  name: string;
  program: string;
  amount: number;
  anchor?: boolean;
}

export interface Strategy {
  id: string;
  title: string;
  description: string;
  percent: number;
  covered: number;
  gap: number;
  funders: StrategyFunder[];
}

export const STRATEGIES: Strategy[] = [
  {
    id: "split",
    title: "Split",
    description:
      "Divide the project into four fundable modules, each pitched to the funder whose priorities fit it best.",
    percent: 90,
    covered: 450000,
    gap: -50000,
    funders: [
      { name: "Aktion Mensch", program: "Inklusion vor Ort", amount: 150000 },
      { name: "Stiftung Wohlfahrtspflege", program: "Teilhabe junger Menschen", amount: 120000 },
      { name: "BMFSFJ", program: "Demokratie leben!", amount: 100000 },
      { name: "Deutsche Postcode Lotterie", program: "Soziale Projekte", amount: 80000 },
    ],
  },
  {
    id: "anchor",
    title: "Anchor & Top-Up",
    description:
      "One large public anchor grant carries the core, smaller foundations close the remaining gap.",
    percent: 100,
    covered: 500000,
    gap: 0,
    funders: [
      { name: "EU ESF Plus", program: "Bildung & Beschäftigung", amount: 350000, anchor: true },
      { name: "Aktion Mensch", program: "Impulsförderung", amount: 100000 },
      { name: "Robert Bosch Stiftung", program: "Gesellschaftlicher Zusammenhalt", amount: 50000 },
    ],
  },
  {
    id: "single",
    title: "Single Funder",
    description:
      "One application, one reporting line. Fastest to write, but capped by the funder's ceiling.",
    percent: 60,
    covered: 300000,
    gap: -200000,
    funders: [
      { name: "Aktion Mensch", program: "Förderprogramm Inklusion", amount: 300000 },
    ],
  },
  {
    id: "sequential",
    title: "Sequential",
    description:
      "Fund the project year by year, handing over to a new funder as each grant period ends.",
    percent: 90,
    covered: 450000,
    gap: -50000,
    funders: [
      { name: "BMBF", program: "Kultur macht stark · 2026", amount: 200000 },
      { name: "Stiftung Mercator", program: "Bildungsgerechtigkeit · 2027", amount: 150000 },
      { name: "Senatsverwaltung Berlin", program: "Jugendförderung · 2028", amount: 100000 },
    ],
  },
];

// ─── Agent simulation ───────────────────────────────────────────────────────

export type AgentState = "drafting" | "needs" | "blocked" | "complete";

export const STATE_ORDER: Record<AgentState, number> = {
  needs: 0,
  blocked: 1,
  drafting: 2,
  complete: 3,
};

export interface WorkStep {
  name: string;
  detail: string;
  base: number; // progress when this step begins
}

export const WORK_STEPS: WorkStep[] = [
  {
    name: "Reading the Förderrichtlinie",
    detail: "Parsing the funder guidelines for eligibility rules, caps and scoring criteria.",
    base: 4,
  },
  {
    name: "Matching your project",
    detail: "Mapping Offene Werkstatt goals onto the priorities of the programme.",
    base: 18,
  },
  {
    name: "Drafting Ausgangslage & Bedarf",
    detail: "Citing the Neukölln Sozialstrukturatlas 2024 as evidence of need.",
    base: 32,
  },
  {
    name: "Writing Zielgruppe & Maßnahmen",
    detail: "Outlining workshop series, mentoring tandems and open-studio formats for 2026–2028.",
    base: 48,
  },
  {
    name: "Building the Kostenplan",
    detail: "Allocating staff, materials and Eigenanteil across the cost plan line by line.",
    base: 64,
  },
  {
    name: "Compliance check",
    detail: "Verifying eligibility rules, de-minimis limits and reporting obligations.",
    base: 80,
  },
  {
    name: "Final polish",
    detail: "Aligning wording with the funder's priorities and preparing the sign-off package.",
    base: 94,
  },
];

export const PORTAL_ERROR = "The funder portal rejected the attachment format. I can retry with PDF/A.";

export const DONE_TEXT = "Application is ready for your review and sign-off.";

export interface QuestionDef {
  text: string;
  topic: string;
  suggestions: string[];
}

export const QUESTIONS: QuestionDef[] = [
  {
    text: "Please specify the target group age distribution for Section 2.3.",
    topic: "Section 2.3 Zielgruppe",
    suggestions: ["Youth aged 12–18", "All ages 6–25", "70% aged 14–17, 30% aged 18–21"],
  },
  {
    text: "How many participants do you expect to reach per year?",
    topic: "Teilnehmendenzahl",
    suggestions: ["120 participants", "85 participants", "150 across 3 workshop groups"],
  },
  {
    text: "What is the planned start date of the funding period?",
    topic: "Projektbeginn",
    suggestions: ["1 March 2026", "1 September 2026", "1 January 2027"],
  },
  {
    text: "Should staff costs follow TVöD E9 or E10 for the project lead?",
    topic: "Personal kosten",
    suggestions: ["TVöD E9", "TVöD E10", "E9 with a 20% top-up"],
  },
  {
    text: "Which cooperation partners should be named with signed letters of intent?",
    topic: "Kooperationspartner",
    suggestions: ["Schule am Wiesengrund", "Jugendamt Neukölln", "Both partners"],
  },
  {
    text: "Is the Eigenanteil (own contribution) covered in cash or in-kind?",
    topic: "Eigenanteil",
    suggestions: ["Covered in cash", "In-kind via workshop space", "50/50 split"],
  },
];

export interface PoolDef {
  funder: string;
  program: string;
  amount: number;
  initials: string;
  docs: number;
  /** Days from today until the funder portal closes for this application. */
  closesIn: number;
  scripted?: { type: "question"; q: number; at: number } | { type: "error"; at: number };
}

// The 40 applications the agents write — 20 funders × base + Modul 2,
// with the scripted "asks you" and "portal error" agents from the reference demo.
export const POOL: PoolDef[] = [
  { funder: "Aktion Mensch", program: "Förderprogramm Inklusion", amount: 150000, initials: "AM", docs: 3, closesIn: 2, scripted: { type: "error", at: 41 } },
  { funder: "EU Horizon Europe", program: "Cluster 2: Inclusive Society", amount: 60000, initials: "EH", docs: 1, closesIn: 34 },
  { funder: "Stiftung Wohlfahrtspflege", program: "Teilhabe junger Menschen", amount: 105000, initials: "W", docs: 2, closesIn: 6, scripted: { type: "error", at: 27 } },
  { funder: "BMBF", program: "Kultur macht stark", amount: 130000, initials: "B", docs: 2, closesIn: 4, scripted: { type: "error", at: 45 } },
  { funder: "Deutsche Postcode Lotterie", program: "Soziale Projekte", amount: 135000, initials: "PL", docs: 2, closesIn: 21 },
  { funder: "EU ESF Plus", program: "Bildung & Beschäftigung", amount: 75000, initials: "EE", docs: 1, closesIn: 3, scripted: { type: "question", q: 0, at: 40 } },
  { funder: "Bertelsmann Stiftung", program: "Chancengerechtigkeit", amount: 115000, initials: "BS", docs: 2, closesIn: 12, scripted: { type: "question", q: 1, at: 56 } },
  { funder: "Heidehof Stiftung", program: "Jugend und Bildung", amount: 310000, initials: "HS", docs: 1, closesIn: 0, scripted: { type: "question", q: 2, at: 43 } },
  { funder: "Erasmus+", program: "KA2 Kooperationspartnerschaften", amount: 245000, initials: "E", docs: 2, closesIn: 2, scripted: { type: "question", q: 3, at: 23 } },
  { funder: "BMBF", program: "Kultur macht stark · Modul 2", amount: 160000, initials: "B", docs: 1, closesIn: 9, scripted: { type: "question", q: 4, at: 45 } },
  { funder: "Bertelsmann Stiftung", program: "Chancengerechtigkeit · Modul 2", amount: 75000, initials: "BS", docs: 1, closesIn: 17, scripted: { type: "question", q: 1, at: 45 } },
  { funder: "Software AG Stiftung", program: "Jugend & Bildung", amount: 25000, initials: "SA", docs: 1, closesIn: 26 },
  { funder: "GlücksSpirale", program: "Wohlfahrtförderung", amount: 265000, initials: "G", docs: 3, closesIn: 8, scripted: { type: "error", at: 33 } },
  { funder: "Deutsche Fernsehlotterie", program: "Kinder- und Jugendhilfe", amount: 305000, initials: "F", docs: 2, closesIn: 5, scripted: { type: "error", at: 52 } },
  { funder: "Joachim Herz Stiftung", program: "Übergang Schule–Beruf", amount: 160000, initials: "JH", docs: 2, closesIn: 15 },
  { funder: "BMFSFJ", program: "Demokratie leben!", amount: 300000, initials: "BM", docs: 2, closesIn: 11 },
  { funder: "Robert Bosch Stiftung", program: "Gesellschaftlicher Zusammenhalt", amount: 140000, initials: "RB", docs: 1, closesIn: 29 },
  { funder: "Stiftung Mercator", program: "Bildungsgerechtigkeit", amount: 105000, initials: "SM", docs: 2, closesIn: 3 },
  { funder: "Senatsverwaltung Berlin", program: "Jugendförderung", amount: 195000, initials: "SB", docs: 2, closesIn: 7, scripted: { type: "error", at: 55 } },
  { funder: "Volkswagen Stiftung", program: "Gesellschaftliche Transformationen", amount: 125000, initials: "VS", docs: 2, closesIn: 19 },
  { funder: "Deutsche Bundesstiftung Umwelt", program: "Umweltbildung", amount: 300000, initials: "BU", docs: 1, closesIn: 24 },
  { funder: "Deutsche Stiftung für Engagement", program: "Engagement stärken", amount: 285000, initials: "DS", docs: 2, closesIn: 6 },
  { funder: "Aktion Mensch", program: "Förderprogramm Inklusion · Modul 2", amount: 280000, initials: "AM", docs: 2, closesIn: 13 },
  { funder: "EU Horizon Europe", program: "Cluster 2: Inclusive Society · Modul 2", amount: 20000, initials: "EH", docs: 1, closesIn: 31 },
  { funder: "Stiftung Wohlfahrtspflege", program: "Teilhabe junger Menschen · Modul 2", amount: 255000, initials: "W", docs: 2, closesIn: 2 },
  { funder: "Deutsche Postcode Lotterie", program: "Soziale Projekte · Modul 2", amount: 265000, initials: "PL", docs: 1, closesIn: 22 },
  { funder: "EU ESF Plus", program: "Bildung & Beschäftigung · Modul 2", amount: 45000, initials: "EE", docs: 1, closesIn: 16 },
  { funder: "BMFSFJ", program: "Demokratie leben! · Modul 2", amount: 80000, initials: "BM", docs: 2, closesIn: 10 },
  { funder: "Robert Bosch Stiftung", program: "Gesellschaftlicher Zusammenhalt · Modul 2", amount: 75000, initials: "RB", docs: 1, closesIn: 27 },
  { funder: "Stiftung Mercator", program: "Bildungsgerechtigkeit · Modul 2", amount: 180000, initials: "SM", docs: 2, closesIn: 4 },
  { funder: "Heidehof Stiftung", program: "Jugend und Bildung · Modul 2", amount: 85000, initials: "HS", docs: 1, closesIn: 18 },
  { funder: "Senatsverwaltung Berlin", program: "Jugendförderung · Modul 2", amount: 55000, initials: "SB", docs: 1, closesIn: 23 },
  { funder: "Erasmus+", program: "KA2 Kooperationspartnerschaften · Modul 2", amount: 65000, initials: "E", docs: 2, closesIn: 28 },
  { funder: "Volkswagen Stiftung", program: "Gesellschaftliche Transformationen · Modul 2", amount: 40000, initials: "VS", docs: 1, closesIn: 33 },
  { funder: "Deutsche Bundesstiftung Umwelt", program: "Umweltbildung · Modul 2", amount: 190000, initials: "BU", docs: 2, closesIn: 9 },
  { funder: "Deutsche Stiftung für Engagement", program: "Engagement stärken · Modul 2", amount: 135000, initials: "DS", docs: 1, closesIn: 14 },
  { funder: "Software AG Stiftung", program: "Jugend & Bildung · Modul 2", amount: 125000, initials: "SA", docs: 1, closesIn: 5, scripted: { type: "question", q: 3, at: 42 } },
  { funder: "GlücksSpirale", program: "Wohlfahrtförderung · Modul 2", amount: 240000, initials: "G", docs: 2, closesIn: 3, scripted: { type: "question", q: 5, at: 70 } },
  { funder: "Deutsche Fernsehlotterie", program: "Kinder- und Jugendhilfe · Modul 2", amount: 285000, initials: "F", docs: 3, closesIn: 12, scripted: { type: "error", at: 47 } },
  { funder: "Joachim Herz Stiftung", program: "Übergang Schule–Beruf · Modul 2", amount: 190000, initials: "JH", docs: 2, closesIn: 6, scripted: { type: "error", at: 55 } },
];

// ─── Project documents (needs-from-you sidebar) ─────────────────────────────

export type DocStatus = "verified" | "confirm" | "upload";

/** A file the human actually picked from disk and attached to a document. */
export interface DocFile {
  name: string;
  size: number;
  at: string; // ISO timestamp of the upload
}

export interface DocDef {
  id: string;
  name: string;
  status: DocStatus;
  description?: string;
  excerpt?: string;
  /** Staged or stored upload — staged until the human confirms. */
  file?: DocFile;
  /** When the human confirmed the document. */
  verifiedAt?: string;
}

export const DOCS: DocDef[] = [
  {
    id: "freistellung",
    name: "Freistellungsbescheid",
    status: "upload",
    description: "Proof of Gemeinnützigkeit from the Finanzamt, no older than 3 years.",
  },
  {
    id: "satzung",
    name: "Vereinsatzung",
    status: "confirm",
    description: "An agent read this from your file. Is it still correct?",
    excerpt: "§2 Zweck: Förderung der Jugendhilfe und der Bildung im Bezirk Neukölln.",
  },
  {
    id: "kooperation",
    name: "Kooperationsvereinbarung",
    status: "confirm",
    description: "An agent read this from your file. Is it still correct?",
    excerpt: "Bezirksamt Neukölln, Jugendamt · signed 12.02.2025 · valid until 2028.",
  },
  {
    id: "finanzplan",
    name: "Gesamtfinanzierungsplan 2026",
    status: "verified",
  },
  {
    id: "konzept",
    name: "Konzeptpapier „Offene Werkstatt“",
    status: "verified",
  },
];

export const formatEur = (n: number) =>
  n.toLocaleString("de-DE", { minimumFractionDigits: 0 }).replace(/,/g, ".") + " €";

/** Human file size for uploaded documents — "240 KB", "1.8 MB". */
export const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
