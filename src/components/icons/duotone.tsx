/**
 * Duotone icon set — hand-tuned companions to the Solar outline set.
 * Each icon layers a soft filled body (≈14% currentColor) beneath the bold
 * 2.5px outline, so on a tinted tile both tones of the same hue read clearly.
 */
import type { CSSProperties } from "react";

export interface DuotoneIconProps {
  size?: number;
  /** Bold outline thickness — the design system default is 2.5px. */
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}

/* ── Split — branching paths inside a soft squircle ─────────────────────── */
const BODY_SplitDuotone =
  '<path fill="currentColor" fill-opacity="0.13" stroke="none" d="M2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2C16.714 2 19.0711 2 20.5355 3.46447C22 4.92893 22 7.28595 22 12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12Z"/><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"><path d="M2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2C16.714 2 19.0711 2 20.5355 3.46447C22 4.92893 22 7.28595 22 12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12Z"/><path d="M12 7V12.5C12 14.7091 13.7909 16.5 16 16.5"/><path stroke-linejoin="round" d="M16 16.5H18M16.5 18L18 16.5L16.5 15"/><path d="M12 7C12 7 9.79086 7 8 7C7 7 6.5 7.5 6.5 7.5"/><path stroke-linejoin="round" d="M8 16.5H6M7.5 18L6 16.5L7.5 15"/><path d="M8 16.5C10.2091 16.5 12 14.7091 12 12.5V7"/></g>';

/* ── Anchor — soft horseshoe body with pole marks ───────────────────────── */
const BODY_MagnetDuotone =
  '<path fill="currentColor" fill-opacity="0.13" stroke="none" d="M6.5 3H10.7V11.5A1.9 1.9 0 0 0 13.3 11.5V3H17.5V12A5.5 5.5 0 0 1 6.5 12Z"/><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"><path d="M6.5 3H10.7V11.5A1.9 1.9 0 0 0 13.3 11.5V3H17.5V12A5.5 5.5 0 0 1 6.5 12V3Z"/><path d="M6.5 6.4H10.7"/><path d="M13.3 6.4H17.5"/></g>';

/* ── Single — one solid tower, quiet side wings ─────────────────────────── */
const BODY_BuildingsDuotone =
  '<path fill="currentColor" fill-opacity="0.13" stroke="none" d="M7 6C7 4.11438 7 3.17157 7.58579 2.58579C8.17157 2 9.11438 2 11 2H13C14.8856 2 15.8284 2 16.4142 2.58579C17 3.17157 17 4.11438 17 6V22H7V6Z"/><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"><path d="M22 22L2 22"/><path d="M17 22V6C17 4.11438 17 3.17157 16.4142 2.58579C15.8284 2 14.8856 2 13 2H11C9.11438 2 8.17157 2 7.58579 2.58579C7 3.17157 7 4.11438 7 6V22"/><path d="M21 22V11.5C21 10.0955 21 9.39331 20.6629 8.88886C20.517 8.67048 20.3295 8.48298 20.1111 8.33706C19.6067 8 18.9045 8 17.5 8"/><path d="M3 22V11.5C3 10.0955 3 9.39331 3.33706 8.88886C3.48298 8.67048 3.67048 8.48298 3.88886 8.33706C4.39331 8 5.09554 8 6.5 8"/><path d="M12 22V19"/><path d="M10 5H14"/><path d="M10 8H14"/><path d="M10 11H14"/><path d="M10 14H14"/></g>';

/* ── Sequential — soft rounded diamond with the hand-over arrow ─────────── */
const BODY_RouteDuotone =
  '<path fill="currentColor" fill-opacity="0.13" stroke="none" d="M6.14214 6.14214C8.90356 3.38071 10.2843 2 12 2C13.7157 2 15.0964 3.38071 17.8579 6.14214C20.6193 8.90356 22 10.2843 22 12C22 13.7157 20.6193 15.0964 17.8579 17.8579C15.0964 20.6193 13.7157 22 12 22C10.2843 22 8.90356 20.6193 6.14214 17.8579C3.38071 15.0964 2 13.7157 2 12C2 10.2843 3.38071 8.90356 6.14214 6.14214Z"/><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5"><path d="M6.14214 6.14214C8.90356 3.38071 10.2843 2 12 2C13.7157 2 15.0964 3.38071 17.8579 6.14214C20.6193 8.90356 22 10.2843 22 12C22 13.7157 20.6193 15.0964 17.8579 17.8579C15.0964 20.6193 13.7157 22 12 22C10.2843 22 8.90356 20.6193 6.14214 17.8579C3.38071 15.0964 2 13.7157 2 12C2 10.2843 3.38071 8.90356 6.14214 6.14214Z"/><path stroke-linejoin="round" d="M13.3333 14L16 11.5L13.3333 9M16 11.5L10.6667 11.5C9.77778 11.5 8 12 8 14"/></g>';

function Duo({
  body,
  size = 20,
  strokeWidth = 2.5,
  className,
  style,
}: DuotoneIconProps & { body: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
      dangerouslySetInnerHTML={{
        __html: body.replaceAll('stroke-width="2.5"', `stroke-width="${strokeWidth}"`),
      }}
    />
  );
}

export function IcBranchingDuotone(props: DuotoneIconProps) {
  return <Duo {...props} body={BODY_SplitDuotone} />;
}

export function IcMagnetDuotone(props: DuotoneIconProps) {
  return <Duo {...props} body={BODY_MagnetDuotone} />;
}

export function IcBuildingsDuotone(props: DuotoneIconProps) {
  return <Duo {...props} body={BODY_BuildingsDuotone} />;
}

export function IcRouteDuotone(props: DuotoneIconProps) {
  return <Duo {...props} body={BODY_RouteDuotone} />;
}
