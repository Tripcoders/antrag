"use client";

import { useGrant, countsOf } from "@/lib/sim-store";
import { WORKSPACES, workspaceSubtitle } from "@/lib/grant-data";
import { LogoFull, LogoMark } from "./logo";
import { Dropdown, DropdownChevron, DropdownItem, DropdownLabel } from "./dropdown";
import { IcDangerTriangle, IcLayers } from "@/components/icons/solar";
import { AgentBuddyInline } from "./agent-buddy";

function Counter({ value, label, accent }: { value: number; label: string; accent?: "amber" | "blue" }) {
  return (
    <div className="flex w-12 flex-col items-center leading-none lg:w-[74px]" title={label}>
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
      <span className="mt-1 hidden text-[11px] whitespace-nowrap text-slate-500 lg:block">{label}</span>
    </div>
  );
}

export function AppHeader({ booted }: { booted: boolean }) {
  const { view, setView, workspaceId, setWorkspace, demoBlocker, toggleBlocker, agents, launched } =
    useGrant();
  const c = countsOf(agents);
  const workspace = WORKSPACES.find((w) => w.id === workspaceId) ?? WORKSPACES[0];

  return (
    <header
      className={`relative z-20 shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur-sm ${
        booted ? "animate-header-in" : "opacity-0"
      }`}
    >
      {/*
        Responsive header rows:
        · lg+  : one row — logo · workspace · tabs · counters · blocker
        · md   : row 1 logo · compact workspace · blocker — row 2 tabs · counters
        · sm   : row 1 logo · blocker — row 2 centred tabs
      */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0 px-4 py-3 sm:px-6 lg:h-[76px] lg:flex-nowrap lg:gap-x-4 lg:py-0 lg:pr-20 lg:pl-6">
        {/* Logo */}
        <div className="flex shrink-0 items-center">
          <span className="hidden sm:block">
            <LogoFull markClass="h-9 w-9" wordClass="text-[19px]" />
          </span>
          <span className="sm:hidden">
            <LogoMark className="h-9 w-9" />
          </span>
        </div>

        {/* Workspace dropdown — compact (avatar only) below lg */}
        <Dropdown
          label="Workspace"
          panelWidth="w-[318px]"
          align="left"
          className="hidden min-w-0 md:block"
          trigger={(open) => (
            <span
              className={`flex max-w-[280px] items-center gap-2.5 rounded-xl border py-2 pr-2.5 pl-2 transition-all duration-300 ${
                open
                  ? "border-blue-300 bg-blue-50/50 shadow-[0_0_0_3px_rgba(37,99,235,0.08)]"
                  : "border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300"
              }`}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#235EE7] to-[#25CAE5] text-[10px] font-bold text-white">
                {workspace.initials}
              </span>
              <span className="hidden truncate text-sm font-semibold text-slate-800 lg:inline">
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
                  onClick={() => setWorkspace(w.id)}
                  icon={
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold transition-colors duration-300 ${
                        w.id === workspaceId
                          ? "bg-gradient-to-br from-[#235EE7] to-[#25CAE5] text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {w.initials}
                    </span>
                  }
                  title={w.name}
                  subtitle={workspaceSubtitle(w)}
                />
              ))}
            </>
          )}
        </Dropdown>

        {/* Row-1 spacer (tablet & below) */}
        <div className="min-w-4 flex-1 lg:hidden" />

        {/* Demo blocker — always top-right */}
        <button
          role="switch"
          aria-checked={demoBlocker}
          aria-label="Demo blocker"
          onClick={toggleBlocker}
          className={`hidden shrink-0 cursor-pointer items-center gap-2 rounded-full border border-dashed py-1.5 pr-1.5 pl-3 text-xs font-semibold whitespace-nowrap transition-all duration-300 sm:flex lg:order-last ${
            demoBlocker
              ? "border-rose-300 bg-rose-50 text-rose-600"
              : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
          }`}
        >
          <IcDangerTriangle
            size={14}
            className={`transition-colors duration-300 ${demoBlocker ? "text-rose-500" : "text-slate-400"}`}
          />
          <span className="hidden lg:inline">Demo blocker</span>
          <span
            className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors duration-300 ${
              demoBlocker ? "bg-rose-500" : "bg-slate-200"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                demoBlocker ? "translate-x-4" : ""
              }`}
            />
          </span>
        </button>

        {/* Row break — pushes the tabs onto their own line below lg */}
        <div aria-hidden className="my-1 h-px w-full basis-full bg-slate-100 sm:my-2 lg:hidden" />

        {/* View switch with gliding pill */}
        <nav
          aria-label="View"
          className="relative mx-auto flex w-fit shrink-0 rounded-full bg-slate-100/90 p-1 md:mx-0"
        >
          <span
            aria-hidden
            className={`absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-[0_1px_3px_rgba(15,23,42,0.10),0_0_0_1px_rgba(15,23,42,0.03)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              view === "agents" ? "translate-x-full" : "translate-x-0"
            }`}
          />
          <button
            onClick={() => setView("strategy")}
            aria-pressed={view === "strategy"}
            className="relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors duration-300 outline-none sm:px-5"
          >
            <IcLayers
              size={15}
              className={`transition-colors duration-300 ${
                view === "strategy" ? "text-blue-600" : "text-slate-400"
              }`}
            />
            <span className={view === "strategy" ? "text-slate-900" : "text-slate-500"}>Strategy</span>
          </button>
          <button
            onClick={() => setView("agents")}
            aria-pressed={view === "agents"}
            className="relative z-10 flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors duration-300 outline-none sm:px-5"
          >
            <AgentBuddyInline
              size={15}
              className={`transition-opacity duration-300 ${view === "agents" ? "opacity-100" : "opacity-60"}`}
            />
            <span className={view === "agents" ? "text-slate-900" : "text-slate-500"}>Agents</span>
          </button>
        </nav>

        {/* Row-2 spacer (desktop) */}
        <div className="hidden flex-1 lg:block" />

        {/* Counters — tablet: right end of the tab row · desktop: main row */}
        <div className="hidden shrink-0 items-center gap-3 md:flex md:ml-auto lg:ml-0 lg:gap-5">
          <Counter value={launched ? c.total : 0} label="Applications" />
          <Counter value={c.needs} label="Needs you" accent="amber" />
          <Counter value={c.drafting} label="Drafting" />
          <Counter value={c.complete} label="Complete" accent="blue" />
        </div>
      </div>
    </header>
  );
}
