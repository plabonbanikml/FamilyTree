export async function memorialRequest(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("serverError");
  }

  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new Error("serverError");
  }

  if (!response.ok) {
    throw new Error(result?.error || "serverError");
  }

  return result;
}
