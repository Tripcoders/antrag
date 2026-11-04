/*
 * Solar-style DUO-TONE icons — hand-drawn for the four funding strategies.
 *
 * Every glyph is built from two tones of ONE hue, both driven by
 * currentColor: the solid body at full strength and a secondary layer at
 * 38% of the same colour. Whatever colour a card assumes, the icon
 * automatically carries a two-tone version of exactly that colour —
 * no gradients, no background tile, the flat glyph stands bare on the card.
 */
import type { CSSProperties, ReactNode } from "react";

export interface SolarDuotoneIconProps {
  size?: number;
  className?: string;
  style?: CSSProperties;
}

/** The quiet second tone — the same hue, softened. */
const TINT = 0.38;

function DuotoneSvg({
  size = 20,
  className,
  style,
  children,
}: SolarDuotoneIconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {children}
    </svg>
  );
}

/* ── Split — the project divided into four fundable modules ──────────────
   A 2×2 of rounded tiles; the diagonal pair carries the full tone, the
   other pair the softened one. Reads as "cut into parts" instantly. */
export function IcSplitDuotone({ size, className, style }: SolarDuotoneIconProps) {
  return (
    <DuotoneSvg size={size} className={className} style={style}>
      <g fill="currentColor">
        <rect x="3" y="3" width="8" height="8" rx="2.2" />
        <rect x="13" y="13" width="8" height="8" rx="2.2" />
      </g>
      <g fill="currentColor" opacity={TINT}>
        <rect x="13" y="3" width="8" height="8" rx="2.2" />
        <rect x="3" y="13" width="8" height="8" rx="2.2" />
      </g>
    </DuotoneSvg>
  );
}

/* ── Anchor & Top-Up — one large public anchor carries the core ──────────
   The literal anchor: softened ring and crossbar, solid shank and sweep.
   Two tones, one hue — the heavy parts are the anchor's full colour. */
export function IcAnchorDuotone({ size, className, style }: SolarDuotoneIconProps) {
  return (
    <DuotoneSvg size={size} className={className} style={style}>
      <g fill="currentColor" opacity={TINT}>
        {/* ring */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12 2a2.7 2.7 0 1 0 0 5.4A2.7 2.7 0 0 0 12 2Zm0 1.6a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z"
        />
        {/* crossbar */}
        <rect x="7.3" y="8.8" width="9.4" height="2.1" rx="1.05" />
      </g>
      <g fill="currentColor">
        {/* shank */}
        <rect x="10.9" y="7" width="2.2" height="12.6" rx="1.1" />
      </g>
      {/* the sweep */}
      <path
        d="M4.4 12.3C4.4 16.9 7.7 20.4 12 20.4C16.3 20.4 19.6 16.9 19.6 12.3"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </DuotoneSvg>
  );
}

/* ── Single Funder — one source, one ceiling ─────────────────────────────
   A single bold coin: softened rim around a solid face. Nothing else —
   one shape for one funder. */
export function IcSingleDuotone({ size, className, style }: SolarDuotoneIconProps) {
  return (
    <DuotoneSvg size={size} className={className} style={style}>
      <path
        fill="currentColor"
        opacity={TINT}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 3.1a8.9 8.9 0 1 0 0 17.8 8.9 8.9 0 0 0 0-17.8Zm0 3.3a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2Z"
      />
      <circle cx="12" cy="12" r="5.6" fill="currentColor" />
    </DuotoneSvg>
  );
}

/* ── Sequential — funded year by year ────────────────────────────────────
   Three ascending bars on one baseline; the earlier years sit in the
   softened tone, the final year lands at full strength. */
export function IcSequentialDuotone({ size, className, style }: SolarDuotoneIconProps) {
  return (
    <DuotoneSvg size={size} className={className} style={style}>
      <g fill="currentColor" opacity={TINT}>
        <rect x="3.2" y="14.6" width="4.8" height="6.4" rx="2.2" />
        <rect x="9.6" y="10.2" width="4.8" height="10.8" rx="2.2" />
      </g>
      <rect x="16" y="5" width="4.8" height="16" rx="2.2" fill="currentColor" />
    </DuotoneSvg>
  );
}
