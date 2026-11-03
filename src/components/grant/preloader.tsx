"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark, LogoWordmark } from "./logo";

/**
 * Boot screen. A small, horizontal official lockup fades in and rises up;
 * the icon FILLS IN bottom-up like liquid while the wordmark settles
 * beside it. No gradients, no spinner — quiet and deliberate.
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
      {/* Horizontal official lockup — icon left, wordmark right */}
      <div className="pre-rise relative flex items-center gap-[14px]">
        {/* The icon: a ghost copy underneath, the full mark fills in above it */}
        <div className="relative h-11 w-11 shrink-0">
          <LogoMark className="absolute inset-0 h-full w-full opacity-[0.14]" />
          <div className="pre-fill absolute inset-0">
            <LogoMark className="h-full w-full" />
          </div>
        </div>

        <div className="pre-word">
          <LogoWordmark className="h-[33px] w-auto" />
        </div>
      </div>
    </div>
  );
}
