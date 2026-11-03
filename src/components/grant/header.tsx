"use client";

import { ChevronDown, CircleAlert, Layers, Users, Building2 } from "lucide-react";
import { useGrant, countsOf } from "@/lib/sim-store";
import { WORKSPACES } from "@/lib/grant-data";

function Counter({ value, label, accent }: { value: number; label: string; accent?: "amber" | "blue" }) {
  return (
    <div className="flex w-12 flex-col items-center leading-none lg:w-16" title={label}>
      <span
        className={`text-lg font-bold tabular-nums sm:text-xl ${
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

export function AppHeader() {
  const { view, setView, workspace, setWorkspace, demoBlocker, toggleBlocker, agents, launched } = useGrant();
  const c = countsOf(agents);

  return (
    <header className="relative z-20 shrink-0 border-b border-slate-200 bg-white">
      <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6">
        {/* Logo */}
        <div className="flex shrink-0 items-center">
          <div className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-blue-600 shadow-sm">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 text-white" fill="currentColor" aria-hidden>
              <rect x="3" y="3" width="8" height="8" rx="2" />
              <rect x="13" y="3" width="8" height="8" rx="2" />
              <rect x="3" y="13" width="8" height="8" rx="2" />
              <path d="M17 13a1 1 0 0 1 1 1v2h2a1 1 0 1 1 0 2h-2v2a1 1 0 1 1-2 0v-2h-2a1 1 0 1 1 0-2h2v-2a1 1 0 0 1 1-1Z" />
            </svg>
          </div>
          <span className="ml-2 text-[19px] font-extrabold tracking-tight text-blue-900">
            antragplus
          </span>
        </div>

        <div className="mx-1 hidden h-6 w-px bg-slate-200 md:block" />

        {/* Workspace select */}
        <div className="relative hidden min-w-0 lg:block">
          <Building2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <select
            aria-label="Workspace"
            value={workspace}
            onChange={(e) => setWorkspace(e.target.value)}
            className="w-full max-w-[260px] cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm font-semibold text-slate-800 shadow-sm outline-none transition-colors hover:border-slate-300 focus:border-blue-500"
          >
            {WORKSPACES.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>

        {/* View switch */}
        <nav aria-label="View" className="ml-1 flex shrink-0 items-center rounded-full bg-slate-100 p-1">
          <button
            onClick={() => setView("strategy")}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all sm:px-4 ${
              view === "strategy" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Layers className={`h-4 w-4 ${view === "strategy" ? "text-blue-600" : "text-slate-400"}`} />
            Strategy
          </button>
          <button
            onClick={() => setView("agents")}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all sm:px-4 ${
              view === "agents" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Users className={`h-4 w-4 ${view === "agents" ? "text-blue-600" : "text-slate-400"}`} />
            Agents
          </button>
        </nav>

        <div className="flex-1" />

        {/* Counters */}
        <div className="hidden shrink-0 items-center gap-1 md:flex lg:gap-2">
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
          className={`hidden shrink-0 items-center gap-2 rounded-full border border-dashed py-1.5 pr-1.5 pl-3 text-xs font-semibold whitespace-nowrap transition-colors sm:flex ${
            demoBlocker
              ? "border-rose-300 bg-rose-50 text-rose-600"
              : "border-slate-300 bg-white text-slate-600 hover:border-slate-400"
          }`}
        >
          <CircleAlert className={`h-3.5 w-3.5 ${demoBlocker ? "text-rose-500" : "text-slate-400"}`} />
          <span className="hidden lg:inline">Demo blocker</span>
          <span
            className={`relative inline-block h-5 w-9 shrink-0 rounded-full transition-colors ${
              demoBlocker ? "bg-rose-500" : "bg-slate-200"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                demoBlocker ? "translate-x-4" : ""
              }`}
            />
          </span>
        </button>
      </div>
    </header>
  );
}
