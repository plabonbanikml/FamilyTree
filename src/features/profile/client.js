export async function profileRequest(path, options = {}) {
  const response = await fetch(path, { credentials: "same-origin", cache: "no-store", ...options });
  let result;
  try { result = await response.json(); }
  catch { throw new Error("serverError"); }
  if (!response.ok) throw new Error(result.error || "serverError");
  return result;
}

export function updateProfile(input) {
  return profileRequest("/api/profile", {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });
}

const PROFILE_UPDATED_EVENT = "familytree:profile-updated";

export function notifyProfileUpdated(profile) {
  const detail = { id: profile.id, name: profile.displayName };
  if (profile?.images?.avatar !== undefined) {
    detail.avatar = profile.images.avatar;
  } else if (profile?.avatar !== undefined) {
    detail.avatar = profile.avatar;
  }
  window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail }));
}

export function subscribeToProfileUpdates(listener) {
  window.addEventListener(PROFILE_UPDATED_EVENT, listener);
  return () => window.removeEventListener(PROFILE_UPDATED_EVENT, listener);
}
