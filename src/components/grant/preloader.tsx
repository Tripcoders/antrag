"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark, LogoWordmark } from "./logo";

/**
 * Boot screen: the mark fills bottom-up, the wordmark wipes in from the
 * left, everything holds a beat, then the whole veil dissolves and the
 * app rises in underneath. Quiet, deliberate, no spinner.
 */
export function Preloader({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const t1 = setTimeout(() => setLeaving(true), 2300);
    const t2 = setTimeout(() => doneRef.current(), 2900);
    return () => {
      document.body.style.overflow = "";
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#f8fafc] transition-opacity duration-[600ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
        leaving ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* faint brand halo — barely there */}
      <div className="absolute h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(37,202,229,0.09),rgba(35,94,231,0.05)_45%,transparent_72%)]" />

      <div className="relative flex items-center gap-[14px]">
        <div className="logo-fill">
          <LogoMark className="h-[64px] w-[64px]" />
        </div>
        <div className="logo-wipe translate-y-[1px]">
          <LogoWordmark className="h-[30px] w-auto" />
        </div>
      </div>

      {/* soft baseline under the lockup */}
      <div className="logo-baseline absolute bottom-[calc(50%-72px)] h-px w-0 bg-gradient-to-r from-transparent via-slate-300/70 to-transparent" />
    </div>
  );
}
