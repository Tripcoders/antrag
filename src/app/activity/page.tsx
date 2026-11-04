"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/grant/header";
import { ActivityView } from "@/components/grant/activity-view";
import { SnackbarHost } from "@/components/grant/snackbar";
import { useGrant } from "@/lib/sim-store";

/**
 * /activity — the "See all" overview.
 *
 * Same shell as the workspace (header, glass-on-scroll, snackbars) but the
 * main area is the deep-linked agent activity timeline. Picking a view tab
 * here always navigates back to the workspace with that view open.
 */
export default function ActivityPage() {
  const router = useRouter();
  // True once the page has scrolled beneath the header — it flips the
  // header into its frosted-glass state (95% white + backdrop blur).
  const [scrolled, setScrolled] = useState(false);
  const [headerH, setHeaderH] = useState(76);
  const mainRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // A view tab on this page means "take me back to the workspace".
  const onViewSelect = (v: "strategy" | "agents") => {
    useGrant.getState().setView(v);
    router.push("/");
  };

  // The header floats above the feed, so the content always starts
  // exactly beneath it — measured, not hardcoded.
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
      <AppHeader booted={true} scrolled={scrolled} headerRef={headerRef} onViewSelect={onViewSelect} />

      <main
        ref={mainRef}
        onScroll={(e) => {
          const next = e.currentTarget.scrollTop > 6;
          setScrolled((prev) => (prev === next ? prev : next));
        }}
        className="flex-1 overflow-y-auto"
      >
        <div style={{ paddingTop: headerH }}>
          <div className="animate-view-enter">
            <ActivityView />
          </div>
        </div>
      </main>

      <SnackbarHost />
    </div>
  );
}
