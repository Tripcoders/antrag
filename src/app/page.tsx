"use client";

import { useEffect, useRef } from "react";
import { AppHeader } from "@/components/grant/header";
import { StrategyView } from "@/components/grant/strategy-view";
import { AgentsView } from "@/components/grant/agents-view";
import { useGrant } from "@/lib/sim-store";

export default function Home() {
  const view = useGrant((s) => s.view);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [view]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f8fafc] text-slate-900 antialiased">
      <AppHeader />
      <main ref={mainRef} className="flex-1 overflow-y-auto">
        {view === "strategy" ? <StrategyView /> : <AgentsView />}
      </main>
    </div>
  );
}
