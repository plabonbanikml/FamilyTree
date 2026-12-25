"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { makeVaultAudit } from "@/features/death-vault/mappers";
import { todayIso } from "@/features/death-vault/utils";

export function useVaultSimulation(state, sessionUserName) {
  const t = useTranslations("DeathVault");
  const [protocolOverride, setProtocolOverride] = useState(null);
  const simState = useMemo(
    () => protocolOverride ? { ...state, protocol: protocolOverride } : state,
    [state, protocolOverride]
  );

  function handleUpdateProtocol(updater) {
    setProtocolOverride((current) => updater(current || state.protocol));
  }

  function handleResetProtocol() {
    setProtocolOverride({
      reportSubmitted: false,
      reporterId: null,
      evidence: null,
      reportedAt: null,
      expiresAt: null,
      confirmations: [],
      disputed: false,
      disputeReason: "",
      coolingStartsAt: null,
      coolingEndsAt: null,
      coolingComplete: false,
      manualItemVotes: {},
      simulatedDate: todayIso(),
      auditLog: [makeVaultAudit("audit.protocolReset", sessionUserName || "Vault Owner")],
    });
    toast.success(t("simTab.resetToast"));
  }

  return {
    simState,
    handleUpdateProtocol,
    handleResetProtocol,
    clearSimulation: () => setProtocolOverride(null),
  };
}
