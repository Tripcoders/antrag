"use client";

import { CircleAlert, Layers, Users } from "lucide-react";
import { useGrant, countsOf } from "@/lib/sim-store";
import { WORKSPACES, workspaceSubtitle } from "@/lib/grant-data";
import { LogoFull } from "./logo";
import { Dropdown, DropdownChevron, DropdownItem, DropdownLabel } from "./dropdown";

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
      <div className="flex h-[72px] items-center gap-3 pr-7 pl-4 sm:pr-9 sm:pl-6 lg:gap-4 lg:pr-12">
        {/* Logo */}
        <div className="flex shrink-0 items-center">
          <LogoFull className="h-[26px] w-auto" />
        </div>

        <div className="mx-1 hidden h-6 w-px bg-slate-200 md:block" />

        {/* Workspace dropdown */}
        <Dropdown
          label="Workspace"
          panelWidth="w-[318px]"
          className="hidden min-w-0 lg:block"
          trigger={(open) => (
            <span
              className={`flex max-w-[280px] items-center gap-2.5 rounded-xl border py-2 pr-2.5 pl-3 transition-all duration-300 ${
                open
                  ? "border-blue-300 bg-blue-50/50 shadow-[0_0_0_3px_rgba(37,99,235,0.08)]"
                  : "border-slate-200 bg-white shadow-sm hover:border-slate-300"
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#235EE7] to-[#25CAE5] text-[10px] font-bold text-white">
                {workspace.initials}
              </span>
              <span className="truncate text-sm font-semibold text-slate-800">{workspace.name}</span>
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

        {/* View switch with gliding pill */}
        <nav aria-label="View" className="relative ml-1 flex w-fit shrink-0 rounded-full bg-slate-100/90 p-1">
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
            <Layers
              className={`h-4 w-4 transition-colors duration-300 ${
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
            <Users
              className={`h-4 w-4 transition-colors duration-300 ${
                view === "agents" ? "text-blue-600" : "text-slate-400"
              }`}
            />
            <span className={view === "agents" ? "text-slate-900" : "text-slate-500"}>Agents</span>
          </button>
        </nav>

        <div className="flex-1" />

        {/* Counters — kept clear of the right edge */}
        <div className="hidden shrink-0 items-center gap-2.5 pr-2 md:flex lg:gap-4 lg:pr-4">
          <Counter value={launched ? c.total : 0} label="Applications" />
          <Counter value={c.needs} label="Needs you" accent="amber" />
          <Counter value={c.drafting} label="Drafting" />
          <Counter value={c.complete} label="Complete" accent="blue" />
        </div>

        {/* Demo blocker */}
        <button
          role="switch"
          aria-checked={demoBlocker}
          aria-label="Demo blocker"
          onClick={toggleBlocker}
          className={`hidden shrink-0 cursor-pointer items-center gap-2 rounded-full border border-dashed py-1.5 pr-1.5 pl-3 text-xs font-semibold whitespace-nowrap transition-all duration-300 sm:flex ${
            demoBlocker
              ? "border-rose-300 bg-rose-50 text-rose-600"
              : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
          }`}
        >
          <CircleAlert className={`h-3.5 w-3.5 transition-colors duration-300 ${demoBlocker ? "text-rose-500" : "text-slate-400"}`} />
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
      </div>
    </header>
  );
}
