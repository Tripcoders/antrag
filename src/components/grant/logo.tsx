/**
 * Official antragplus brand assets.
 * Mark = the official app icon (public/brand/logo-icon.png).
 * Wordmark = "antrag" (navy) + "plus" (blue), typeset in Euclid Circular A.
 */

const NAVY = "#293568";
const BLUE = "#235EE7";

export function LogoMark({ className }: { className?: string }) {
  return (
     
    <img
      src="/brand/logo-icon.png"
      alt="antragplus"
      draggable={false}
      className={`select-none object-contain ${className ?? ""}`}
    />
  );
}

export function LogoWordmark({ className }: { className?: string }) {
  return (
    <span
      className={`font-bold tracking-[-0.01em] whitespace-nowrap ${className ?? ""}`}
      style={{ color: NAVY }}
    >
      antrag<span style={{ color: BLUE }}>plus</span>
    </span>
  );
}

export function LogoFull({ markClass = "h-9 w-9", wordClass = "text-[19px]" }: { markClass?: string; wordClass?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark className={`${markClass} drop-shadow-[0_2px_6px_rgba(35,94,231,0.22)]`} />
      <LogoWordmark className={wordClass} />
    </span>
  );
}
