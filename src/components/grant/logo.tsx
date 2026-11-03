/**
 * Official antragplus brand assets, taken verbatim from the uploaded SVG.
 *  · logo-full.svg     — the complete official lockup (icon + wordmark)
 *  · logo-mark.svg     — the icon alone, square-cropped, centred
 *  · logo-wordmark.svg — "antragplus" lettering alone (preloader lockup)
 */

export function LogoFull({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <img
      src="/brand/logo-full.svg"
      alt="antragplus"
      draggable={false}
      className={`select-none object-contain ${className ?? ""}`}
    />
  );
}

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <img
      src="/brand/logo-mark.svg"
      alt="antragplus"
      draggable={false}
      className={`select-none object-contain ${className ?? ""}`}
    />
  );
}

export function LogoWordmark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <img
      src="/brand/logo-wordmark.svg"
      alt="antragplus"
      draggable={false}
      className={`select-none object-contain ${className ?? ""}`}
    />
  );
}
