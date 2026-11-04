/**
 * Spinner — the in-button activity indicator.
 *
 * Every button that triggers a real round trip (confirm an answer, retry
 * an upload, verify a document) shows this inside itself while the API
 * call is in flight — the label dims to "Confirming…" so the click is
 * never silently swallowed.
 */
export function Spinner({
  size = 14,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      className={`shrink-0 animate-spin ${className}`}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
