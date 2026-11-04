"use client";

import { useState, type RefObject } from "react";
import { useGrant, countsOf, type View } from "@/lib/sim-store";
import { WORKSPACES, workspaceSubtitle, type Workspace } from "@/lib/grant-data";
import { LogoFull, LogoMark } from "./logo";
import { Dropdown, DropdownChevron, DropdownItem, DropdownLabel } from "./dropdown";
import { ConfirmSwitch } from "./confirm-switch";
import { IcClipboardList, IcLayers, IcRocket } from "@/components/icons/solar";
import { AgentBuddyInline } from "./agent-buddy";
import { AutopilotReport } from "./autopilot-report";
import { snack } from "./snackbar";
import { cn } from "@/lib/utils";

function Counter({ value, label, accent }: { value: number; label: string; accent?: "amber" | "blue" }) {
  return (
    <div className="flex w-[60px] flex-col items-center leading-none xl:w-[74px]" title={label}>
      <span
        className={`text-lg font-bold tabular-nums transition-colors duration-700 sm:text-xl ${
          accent === "amber" && value > 0
            ? "text-amber-600"
            : accent === "blue" && value > 0
              ? "text-blue-600"
              : "text-slate-900"
        }`}
      >
        {value}
      </span>
      <span className="mt-1 text-[10px] leading-none whitespace-nowrap text-slate-500 xl:text-[11px]">{label}</span>
    </div>
  );
}

/* ── A workspace crest, always presented in a perfect circle ─────────────── */
function OrgLogo({ src, size, active }: { src: string; size: "sm" | "md"; active?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full border bg-white transition-shadow duration-300 ${
        size === "sm" ? "h-7 w-7 p-[2px]" : "h-9 w-9 p-[3px]"
      } ${active ? "border-blue-300 ring-2 ring-blue-100" : "border-slate-200"}`}
    >
      <img src={src} alt="" draggable={false} className="h-full w-full rounded-full object-contain" />
    </span>
  );
}

/* ── Organisation switcher (shared by the mobile and desktop rows) ───────── */
function WorkspaceMenu({ className }: { className?: string }) {
  const { workspaceId, setWorkspace } = useGrant();
  const workspace = WORKSPACES.find((w) => w.id === workspaceId) ?? WORKSPACES[0];
  // Picking another organisation never switches silently — the confirm
  // modal rises first, and only a deliberate confirm performs the move.
  const [pending, setPending] = useState<Workspace | null>(null);

  return (
    <>
      <Dropdown
      label="Organisation"
      panelWidth="w-[318px]"
      align="left"
      className={className}
      trigger={(open) => (
        <span
          className={`flex max-w-[332px] items-center gap-2.5 rounded-xl border py-2 pr-2.5 pl-2 transition-colors duration-300 ${
            open
              ? "border-blue-300 bg-blue-50/50"
              : "border-slate-200 bg-white hover:border-slate-300"
          }`}
        >
          <OrgLogo src={workspace.logo} size="sm" />
          <span className="hidden min-w-0 truncate text-base font-semibold text-slate-800 xl:inline">
            {workspace.name}
          </span>
          <DropdownChevron open={open} />
        </span>
      )}
    >
      {() => (
        <>
          <DropdownLabel>Your organisations</DropdownLabel>
          {WORKSPACES.map((w, i) => (
            <DropdownItem
              key={w.id}
              index={i}
              active={w.id === workspaceId}
              onClick={() => {
                if (w.id !== workspaceId) setPending(w);
              }}
              icon={<OrgLogo src={w.logo} size="md" active={w.id === workspaceId} />}
              title={w.name}
              subtitle={workspaceSubtitle(w)}
            />
          ))}
        </>
      )}
    </Dropdown>

    {pending && (
      <ConfirmSwitch
        current={workspace}
        target={pending}
        onCancel={() => setPending(null)}
        onConfirm={() => {
          setWorkspace(pending.id);
          snack({
            tone: "success",
            title: `Now viewing ${pending.name}`,
            description: "Agents and drafts stay tied to their own organisation.",
          });
          setPending(null);
        }}
      />
    )}
    </>
  );
}

/* ── The Strategy ⇄ Agents pill (shared by both header layouts) ──────────── */
function ViewTabs({
  className,
  onSelect,
}: {
  className?: string;
  /** When provided, tab picks are routed through it — the activity page
      navigates home instead of swapping views in place. */
  onSelect?: (v: View) => void;
}) {
  const { view, setView } = useGrant();
  const select = onSelect ?? setView;

  return (
    <nav aria-label="View" className={cn("relative flex w-fit shrink-0 rounded-full bg-slate-100/90 p-1", className)}>
      <span
        aria-hidden
        className={`absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full border border-slate-200 bg-white transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          view === "agents" ? "translate-x-full" : "translate-x-0"
        }`}
      />
      <button
        onClick={() => select("strategy")}
        aria-pressed={view === "strategy"}
        className="relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2 text-base font-semibold whitespace-nowrap transition-colors duration-300 outline-none sm:px-5"
      >
        <IcLayers
          size={15}
          className={`transition-colors duration-300 ${view === "strategy" ? "text-blue-600" : "text-slate-400"}`}
        />
        <span className={view === "strategy" ? "text-slate-900" : "text-slate-500"}>Strategy</span>
      </button>
      <button
        onClick={() => select("agents")}
        aria-pressed={view === "agents"}
        className="relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2 text-base font-semibold whitespace-nowrap transition-colors duration-300 outline-none sm:px-5"
      >
        <AgentBuddyInline
          size={15}
          className={`transition-opacity duration-300 ${view === "agents" ? "opacity-100" : "opacity-60"}`}
        />
        <span className={view === "agents" ? "text-slate-900" : "text-slate-500"}>Agents</span>
      </button>
    </nav>
  );
}

/* ── Application counters (shared) ───────────────────────────────────────── */
function HeaderCounters({ className }: { className?: string }) {
  const { agents, launched } = useGrant();
  const c = countsOf(agents);

  return (
    <div className={cn("flex shrink-0 items-center gap-3 xl:gap-6", className)}>
      <Counter value={launched ? c.total : 0} label="Applications" />
      <Counter value={c.needs} label="Needs you" accent="amber" />
      <Counter value={c.drafting} label="Drafting" />
      <Counter value={c.complete} label="Complete" accent="blue" />
    </div>
  );
}

/* ── Autopilot switch (shared) ──────────────────────────────────────────────
   The human-in-the-loop control. Off (default): agents pause and ask you
   at every decision — you confirm, they continue. On: agents self-resolve
   routine blockers with the suggested answer, verify documents as they
   arrive and keep drafting; every action is traced in the unblock log, so
   nothing happens silently. While it is on, a report chip next to the
   switch opens the Autopilot report — the value it created, made visible. */
function AutopilotSwitch({ className }: { className?: string }) {
  const { autopilot, setAutopilot, agents, docs } = useGrant();
  const [reportOpen, setReportOpen] = useState(false);

  const toggle = () => {
    const waiting = agents.filter((a) => a.state === "needs" || a.state === "blocked").length;
    const docsToVerify = docs.filter(
      (d) => d.status !== "verified" && (d.status === "confirm" || d.file)
    ).length;
    setAutopilot();
    if (!autopilot) {
      // The switch-on moment names exactly what it just took over —
      // the value is spoken out loud, never buried in a black box.
      const bits: string[] = [];
      if (waiting > 0)
        bits.push(`unblocked ${waiting} waiting agent${waiting === 1 ? "" : "s"}`);
      if (docsToVerify > 0)
        bits.push(`verified ${docsToVerify} document${docsToVerify === 1 ? "" : "s"}`);
      snack({
        tone: "agent",
        title: "Autopilot on",
        description: bits.length
          ? `${bits.join(" and ")} — every action is logged for you.`
          : "Agents now self-resolve routine questions, retries and document checks. Everything is logged.",
        actionLabel: "View report",
        onAction: () => setReportOpen(true),
      });
    } else {
      snack({
        tone: "success",
        title: "Autopilot off",
        description: "Agents will pause and ask you before they continue.",
      });
    }
  };

  const handled = useGrant((s) => s.unblocks.filter((u) => u.by === "autopilot").length);

  return (
    <>
      <button
        role="switch"
        aria-checked={autopilot}
        aria-label="Autopilot"
        title="Autopilot — agents self-resolve routine blockers and verify documents; everything they do is logged for you"
        onClick={toggle}
        className={cn(
          "hidden shrink-0 cursor-pointer items-center gap-2 rounded-full border py-1.5 pr-1.5 pl-3 text-sm font-semibold whitespace-nowrap transition-all duration-300 sm:flex",
          autopilot
            ? "border-blue-300 bg-blue-50 text-blue-700"
            : "border-slate-300 bg-white text-slate-600 hover:border-slate-400",
          className
        )}
      >
        <IcRocket
          size={14}
          className={`transition-colors duration-300 ${autopilot ? "text-blue-600" : "text-slate-400"}`}
        />
        <span className="hidden xl:inline">Autopilot</span>
        <span
          className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors duration-300 ${
            autopilot ? "bg-blue-600" : "bg-slate-200"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full border border-slate-200 bg-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              autopilot ? "translate-x-4" : ""
            }`}
          />
        </span>
      </button>

      {/* While Autopilot is on, its value stays one click away */}
      {autopilot && (
        <button
          onClick={() => setReportOpen(true)}
          title="Open the Autopilot report — what it handled, and what it takes over"
          className="hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/60 py-1.5 pr-2.5 pl-2 text-sm font-bold text-blue-700 transition-all duration-300 hover:border-blue-300 hover:bg-blue-50 sm:flex"
        >
          <IcClipboardList size={13} className="text-blue-500" />
          <span className="tabular-nums">{handled}</span>
          <span className="hidden xl:inline">handled</span>
        </button>
      )}

      {reportOpen && <AutopilotReport onClose={() => setReportOpen(false)} />}
    </>
  );
}

export function AppHeader({
  booted,
  scrolled,
  headerRef,
  onViewSelect,
}: {
  booted: boolean;
  scrolled: boolean;
  headerRef?: RefObject<HTMLElement | null>;
  onViewSelect?: (v: View) => void;
}) {
  return (
    <header
      ref={headerRef}
      className={cn(
        "absolute inset-x-0 top-0 z-20 shrink-0 border-b transition-[background-color,backdrop-filter,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        scrolled
          ? "border-slate-200/80 bg-white/80 shadow-[0_16px_40px_-28px_rgba(15,23,42,0.35)] backdrop-blur-2xl"
          : "border-slate-200/50 bg-white/60 backdrop-blur-xl",
        booted ? "animate-header-in" : "opacity-0"
      )}
    >
      {/*
        Two layouts:
        · < lg    — row 1: brand · organisation · blocker
                    row 2: a dedicated tab bar UNDER the header, its own
                    hairline and air, so navigation never disturbs the
                    organisation dropdown and the content below is pushed down.
        · lg and up — one quiet row on a grid: brand left, tabs dead centre,
                    stats and blocker right. Nothing else changed.
      */}

      {/* ── Tablet & phone ── */}
      <div className="lg:hidden">
        {/* Row 1 — brand · hairline · organisation · counters · blocker */}
        <div className="flex items-center gap-x-3 px-4 py-3 sm:px-6">
          <div className="flex shrink-0 items-center">
            <span className="hidden sm:block">
              <LogoFull className="h-[30px] w-auto" />
            </span>
            <span className="sm:hidden">
              <LogoMark className="h-[34px] w-[34px]" />
            </span>
          </div>
          {/* A quiet hairline separates the brand from the workspace switcher */}
          <span aria-hidden className="hidden h-7 w-px shrink-0 bg-slate-200 md:mx-1 md:block" />
          <WorkspaceMenu className="hidden min-w-0 md:block" />
          <div className="min-w-4 flex-1" />
          <HeaderCounters />
          <AutopilotSwitch className="lg:hidden" />
        </div>

        {/* Row 2 — the tab bar, strictly beneath the header */}
        <div className="flex justify-center border-t border-slate-100 px-4 py-2.5 sm:px-6">
          <ViewTabs onSelect={onViewSelect} />
        </div>
      </div>

      {/* ── Desktop: brand · hairline · organisation · tabs centred · stats ── */}
      <div className="hidden h-[76px] items-center gap-x-6 px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:gap-x-8 xl:px-8">
        <div className="flex min-w-0 items-center">
          <LogoFull className="h-[30px] w-auto shrink-0" />
          {/* The brand and the organisation live on either side of a
              hairline — the switcher breathes to its right */}
          <span aria-hidden className="mx-6 h-7 w-px shrink-0 bg-slate-200" />
          <WorkspaceMenu className="min-w-0" />
        </div>
        <div className="flex justify-center">
          <ViewTabs onSelect={onViewSelect} />
        </div>
        <div className="flex min-w-0 items-center justify-end gap-6">
          <HeaderCounters />
          <AutopilotSwitch />
        </div>
      </div>
    </header>
  );
}
