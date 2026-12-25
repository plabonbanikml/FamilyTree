// Browser transport for the authenticated owner vault APIs.
export async function vaultRequest(url, options = {}) {
  try {
    const response = await fetch(url, {
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, status: response.status, code: data?.error || "error", data };
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { ok: false, status: response.status, code: "invalidResponse", data: null };
    }
    return { ok: true, status: response.status, data };
  } catch {
    return { ok: false, status: 0, code: "network", data: null };
  }
}
