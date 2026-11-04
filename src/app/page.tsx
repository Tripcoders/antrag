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
  // True once the feed has scrolled beneath the header — it deepens the
  // header's frosted glass (always translucent + blurred, a touch more
  // solid and shadowed once content passes underneath).
  const [scrolled, setScrolled] = useState(false);
  const [headerH, setHeaderH] = useState(76);
  const mainRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // When a snackbar link jumps to a highlighted agent, the card glides
    // itself into view — a top-reset here would fight that scroll.
    if (!useGrant.getState().highlightAgentId) {
      mainRef.current?.scrollTo({ top: 0 });
    }
  }, [view]);

  // The header floats above the feed, so the content always starts
  // exactly beneath it — measured, not hardcoded, because the header's
  // height changes across breakpoints (tab bar on <lg).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const measure = () => setHeaderH(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-[#f8fafc] text-slate-900 antialiased">
      {!booted && <Preloader onDone={() => setBooted(true)} />}

      <AppHeader booted={booted} scrolled={scrolled} headerRef={headerRef} />

      <main
        ref={mainRef}
        onScroll={(e) => {
          const next = e.currentTarget.scrollTop > 6;
          setScrolled((prev) => (prev === next ? prev : next));
        }}
        className="flex-1 overflow-y-auto"
      >
        {/* key={view} replays the entrance each time Strategy ⇄ Agents switches */}
        <div style={{ paddingTop: headerH }}>
          <div key={view} className={booted ? "animate-view-enter" : "opacity-0"}>
            {booted ? view === "strategy" ? <StrategyView /> : <AgentsView /> : null}
          </div>
        </div>
      </main>

      <SnackbarHost />
    </div>
  );
}
