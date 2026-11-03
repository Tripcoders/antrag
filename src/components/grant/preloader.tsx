"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark, LogoWordmark } from "./logo";

/**
 * Boot screen. The official logo fades in and rises up, then the icon
 * FILLS IN bottom-up like liquid; the wordmark settles underneath, a
 * hairline draws itself, and the veil dissolves. Quiet, deliberate,
 * no spinner.
 */
export function Preloader({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const doneRef = useRef(onDone);

  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const t1 = setTimeout(() => setLeaving(true), 2700);
    const t2 = setTimeout(() => doneRef.current(), 3300);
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
      <div className="absolute h-[480px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(37,202,229,0.09),rgba(35,94,231,0.05)_45%,transparent_72%)]" />

      <div className="pre-rise relative flex flex-col items-center">
        {/* The icon: a ghost copy underneath, the full mark fills in above it */}
        <div className="relative h-[88px] w-[88px]">
          <LogoMark className="absolute inset-0 h-full w-full opacity-[0.14]" />
          <div className="pre-fill absolute inset-0">
            <LogoMark className="h-full w-full" />
          </div>
        </div>

        <div className="pre-word mt-7">
          <LogoWordmark className="text-[30px]" />
        </div>

        {/* soft baseline under the lockup */}
        <div className="pre-baseline mt-6 h-px bg-gradient-to-r from-transparent via-slate-300/70 to-transparent" />
      </div>
    </div>
  );
}
