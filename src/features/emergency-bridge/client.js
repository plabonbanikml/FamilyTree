export async function fetchPublicBridgeCard(token, { signal } = {}) {
  const res = await fetch(`/api/emergency-bridge/public/${encodeURIComponent(token)}`, {
    cache: "no-store",
    signal,
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.id ? data : null;
}

export async function dispatchBridgeAlert(payload) {
  const response = await fetch("/api/emergency-bridge/alert", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  return data?.ok && data.dispatch ? data.dispatch : null;
}
