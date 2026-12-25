import "server-only";
import { HttpError } from "@/lib/httpError";

export function assertEditableVault(vault) {
  const status = vault?.releaseCase?.status || "ACTIVE";
  if (status === "VERIFYING" || status === "COOLING") {
    throw new HttpError("editLockedDuringReport", 409);
  }
}

