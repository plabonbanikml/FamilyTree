import "server-only";
import { headers } from "next/headers";
import { auth } from "./auth";

// Connect this to a verified server session when real authentication is built.
// The frontend demo user, request headers, and request bodies are not identities.
export async function getCurrentUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user?.emailVerified ? session.user.id : null;
}
