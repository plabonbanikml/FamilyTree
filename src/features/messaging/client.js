// Browser requests only. The server derives identity from the verified session.
export { useUnreadMessages } from "@/features/messaging/useUnreadMessages";

export async function messagingRequest(path, options = {}) {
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

export function messagingMutation(path, method, body) {
  return messagingRequest(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}

export function notifyMessageChange() {
  window.dispatchEvent(new Event("familytree:messages-changed"));
}
