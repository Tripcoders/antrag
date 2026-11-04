/*
 * Time & date helpers — the app's shared clock.
 *
 * Every timestamp, deadline and log entry in the product flows through
 * here so "today", "yesterday" and the closing dates always read the
 * same way: quiet, tabular, human.
 */

/** "14:32" — the standard stamp for anything that happened today. */
export const fmtTime = (input: string | number | Date) =>
  new Date(input).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/** "7 Nov 2026" — short date for chips, rows and matrix cells. */
export const fmtDateShort = (input: string | number | Date) =>
  new Date(input).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** "7 Nov" — when the year is noise (deadlines always sit in this cycle). */
export const fmtDateMini = (input: string | number | Date) =>
  new Date(input).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** "Tuesday, 4 November" — the sidebar's daily heading. */
export const fmtToday = () =>
  new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

/** "Today" / "Yesterday" / "7 Nov 2026" — groups history by calendar day. */
export const fmtDayLabel = (input: string | number | Date) => {
  const d = new Date(input);
  const now = new Date();
  const yesterday = new Date(Date.now() - 86_400_000);
  if (sameDay(d, now)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return fmtDateShort(d);
};

/** "Today 14:32" / "Yesterday 09:14" / "7 Nov, 14:32" — for pause stamps. */
export const fmtStamp = (input: string | number | Date) => {
  const d = new Date(input);
  const label = fmtDayLabel(d);
  return label === "Today" || label === "Yesterday" ? `${label} ${fmtTime(d)}` : `${fmtDateMini(d)}, ${fmtTime(d)}`;
};

// ─── Application deadlines ──────────────────────────────────────────────────

/** Funder portals close at 18:00 on the closing day. */
export const DEADLINE_HOUR = 18;

/** The absolute closing date for an application that closes in N days. */
export const deadlineDate = (closesIn: number) => {
  const d = new Date();
  d.setDate(d.getDate() + closesIn);
  d.setHours(DEADLINE_HOUR, 0, 0, 0);
  return d;
};

export interface DeadlineInfo {
  /** Absolute closing date/time. */
  date: Date;
  /** "Closes today" / "1 day left" / "3 days left". */
  chip: string;
  /** Urgency classes for the chip. */
  chipCls: string;
  /** Quiet text colour for the closing line itself. */
  textCls: string;
}

const CHIP_URGENT = "bg-rose-50 text-rose-600";
const CHIP_SOON = "bg-amber-50 text-amber-700";
const CHIP_CALM = "bg-slate-100 text-slate-500";

/**
 * How long is left to submit — and how loud should we be about it.
 * ≤ 3 days reads urgent (rose), ≤ 7 days soon (amber), rest is calm.
 */
export const deadlineInfo = (closesIn: number): DeadlineInfo => {
  const date = deadlineDate(closesIn);
  if (closesIn <= 0)
    return { date, chip: "Closes today", chipCls: CHIP_URGENT, textCls: "text-rose-600" };
  if (closesIn <= 3)
    return {
      date,
      chip: closesIn === 1 ? "1 day left" : `${closesIn} days left`,
      chipCls: CHIP_URGENT,
      textCls: "text-rose-600",
    };
  if (closesIn <= 7)
    return {
      date,
      chip: `${closesIn} days left`,
      chipCls: CHIP_SOON,
      textCls: "text-slate-500",
    };
  return {
    date,
    chip: `${closesIn} days left`,
    chipCls: CHIP_CALM,
    textCls: "text-slate-500",
  };
};
