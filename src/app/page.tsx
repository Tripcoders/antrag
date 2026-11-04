"use client";

import { useEffect, useRef, useState } from "react";
import { AppHeader } from "@/components/grant/header";
import { StrategyView } from "@/components/grant/strategy-view";
import { AgentsView } from "@/components/grant/agents-view";
import { Preloader } from "@/components/grant/preloader";
import { SnackbarHost } from "@/components/grant/snackbar";
import { useGrant } from "@/lib/sim-store";

export default function Home() {
  const view = useGrant((s) => s.view);
  const [booted, setBooted] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // When a snackbar link jumps to a highlighted agent, the card glides
    // itself into view — a top-reset here would fight that scroll.
    if (!useGrant.getState().highlightAgentId) {
      mainRef.current?.scrollTo({ top: 0 });
    }
  }, [view]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f8fafc] text-slate-900 antialiased">
      {!booted && <Preloader onDone={() => setBooted(true)} />}

      <AppHeader booted={booted} />

      <main ref={mainRef} className="flex-1 overflow-y-auto">
        {/* key={view} replays the entrance each time Strategy ⇄ Agents switches */}
        <div key={view} className={booted ? "animate-view-enter" : "opacity-0"}>
          {booted ? view === "strategy" ? <StrategyView /> : <AgentsView /> : null}
        </div>
      </main>

      <SnackbarHost />
    </div>
  );
}
