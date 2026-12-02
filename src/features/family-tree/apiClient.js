// Browser-only requests. The server derives identity from the session cookie.
export async function familyRequest(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  let result;
  try { result = await response.json(); }
  catch { throw new Error("serverError"); }
  if (!response.ok) throw new Error(result?.error || "serverError");
  return result;
}

export function familyMutation(path, method, body) {
  return familyRequest(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
