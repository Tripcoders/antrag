/**
 * requestUnblock — one round trip for every human confirmation.
 * Throws when the server does not confirm, so the caller can leave the
 * local state untouched (nothing is "unblocked" unless the API says so).
 */
export async function requestUnblock(
  body: Record<string, unknown>
): Promise<{
  ok: true;
  at: string;
  action: string;
  agent?: { id: number; funder: string; program: string; amount: number; step: number; stepName: string };
  doc?: { id: string; name: string };
  unblockedCount?: number;
}> {
  const res = await fetch("/api/unblock", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    throw new Error(data?.error || "The request failed");
  }
  return data;
}
