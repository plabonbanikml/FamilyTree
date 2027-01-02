export async function createEmergencyAlert(payload) {
  const res = await fetch("/api/emergencies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (res.ok) return { ok: true, error: null };
  const data = await res.json().catch(() => null);
  return { ok: false, error: data?.error || null };
}

export async function patchEmergencyAlert(alertId, payload) {
  const res = await fetch(`/api/emergencies/${encodeURIComponent(alertId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.ok;
}
