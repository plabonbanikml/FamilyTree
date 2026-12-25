export async function createEmergencyAlert(payload) {
  const res = await fetch("/api/emergencies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function patchEmergencyAlert(alertId, payload) {
  const res = await fetch(`/api/emergencies/${encodeURIComponent(alertId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.ok;
}
