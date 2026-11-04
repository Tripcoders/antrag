"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { IcAltArrowDown, IcCheck } from "@/components/icons/solar";
import { cn } from "@/lib/utils";

/**
 * A quiet, well-mannered dropdown card.
 * - Opens with a soft rise + settle (no bounce), closes quickly.
 * - Items stagger in by a few milliseconds each.
 * - Soft layered shadow, hairline border, generous rounding.
 */

interface DropdownProps {
  /** Render the trigger content (without the chevron). */
  trigger: (open: boolean) => ReactNode;
  /** Panel content; receives a close() helper. */
  children: (close: () => void) => ReactNode;
  align?: "left" | "right";
  /** Tailwind width class for the panel, e.g. "w-[300px]". */
  panelWidth?: string;
  label?: string;
  className?: string;
}

export function Dropdown({
  trigger,
  children,
  align = "left",
  panelWidth = "w-[300px]",
  label,
  className,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  // Mount immediately when opened (render-time adjustment, per React docs);
  // the effect below schedules the unmount so the exit animation can play.
  if (open && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (!open && mounted) {
      const t = setTimeout(() => setMounted(false), 190);
      return () => clearTimeout(t);
    }
  }, [open, mounted]);

  // Outside click + escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        className="cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
      >
        {trigger(open)}
      </button>

      {mounted && (
        <div
          role="listbox"
          aria-label={label}
          className={cn(
            "absolute top-full z-50 mt-2.5 origin-top overflow-hidden rounded-[20px] border border-slate-200/70 bg-white p-1.5",
            "shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-10px_rgba(15,23,42,0.09),0_24px_56px_-24px_rgba(35,94,231,0.10)]",
            panelWidth,
            align === "right" ? "right-0" : "left-0",
            open ? "animate-dropdown-in" : "animate-dropdown-out"
          )}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

interface DropdownItemProps {
  index?: number;
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export function DropdownItem({ index = 0, icon, title, subtitle, active, onClick }: DropdownItemProps) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      onClick={onClick}
      style={{ "--i": index } as CSSProperties}
      className="drop-item group flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 text-left outline-none transition-colors duration-200 hover:bg-slate-50 focus-visible:bg-slate-50"
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15.5px] leading-tight font-semibold text-slate-800 transition-colors group-hover:text-slate-900">
          {title}
        </span>
        {subtitle && (
          <span className="mt-0.5 block truncate text-xs leading-tight text-slate-400">
            {subtitle}
          </span>
        )}
      </span>
      <IcCheck
        size={15}
        className={cn(
          "shrink-0 text-blue-600 transition-all duration-300",
          active ? "scale-100 opacity-100" : "scale-50 opacity-0"
        )}
      />
    </button>
  );
}

export function DropdownLabel({ children }: { children: ReactNode }) {
  return (
    <div className="px-2.5 pt-2 pb-1.5 text-[10.5px] font-bold tracking-[0.08em] text-slate-400 uppercase">
      {children}
    </div>
  );
}

/** The little chevron that gently tips over when the dropdown opens. */
export function DropdownChevron({ open }: { open: boolean }) {
  return (
    <IcAltArrowDown
      size={15}
      className={cn(
        "shrink-0 text-slate-400 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        open && "rotate-180"
      )}
    />
  );
}
