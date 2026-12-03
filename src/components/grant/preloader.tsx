"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Boot screen. Just a spinner — one quiet ring in the primary colour,
 * nothing else. It fades in immediately and the whole sheet whispers
 * away when the app is ready.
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
      {/* The spinner — primary colour, spinning the whole time it is on
          screen. The entrance (pre-rise) lives on the wrapper: both classes
          set the `animation` shorthand, so sharing one element would let
          the rise cancel the spin — the ring would never rotate. */}
      <div className="pre-rise">
        <span className="inline-block h-9 w-9 animate-spin rounded-full border-[3px] border-blue-600/15 border-t-blue-600" />
      </div>
    </div>
  );
}
