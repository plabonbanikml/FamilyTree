"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { memorialRequest } from "@/features/memorial/client";

const EMPTY_INBOX = { reportableProfiles: [], activeReports: [] };

export function useMemorialProtocolInbox({ sessionUserId, sessionPending }) {
  const t = useTranslations("Memorial");
  const requestSequence = useRef(0);
  const [inboxState, setInboxState] = useState({
    userId: null,
    data: EMPTY_INBOX,
  });
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [reportProfile, setReportProfile] = useState(null);
  const [evidenceName, setEvidenceName] = useState("");

  const loadInbox = useCallback(
    async (signal) => {
      if (!sessionUserId) return;
      const requestId = ++requestSequence.current;
      setLoading(true);
      setLoadError(false);

      try {
        const result = await memorialRequest("/api/memorial/reports", {
          cache: "no-store",
          signal,
        });
        if (
          !Array.isArray(result.reportableProfiles) ||
          !Array.isArray(result.activeReports)
        ) {
          throw new Error("serverError");
        }
        if (signal?.aborted || requestId !== requestSequence.current) return;
        setInboxState({
          userId: sessionUserId,
          data: {
            reportableProfiles: result.reportableProfiles,
            activeReports: result.activeReports,
          },
        });
      } catch {
        if (signal?.aborted || requestId !== requestSequence.current) return;
        setInboxState({ userId: sessionUserId, data: EMPTY_INBOX });
        setLoadError(true);
      } finally {
        if (!signal?.aborted && requestId === requestSequence.current) {
          setLoading(false);
        }
      }
    },
    [sessionUserId],
  );

  useEffect(() => {
    if (sessionPending) return undefined;
    if (!sessionUserId) {
      requestSequence.current += 1;
      return undefined;
    }

    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        void loadInbox(controller.signal);
      }
    });
    return () => controller.abort();
  }, [loadInbox, sessionPending, sessionUserId]);

  const inbox = useMemo(
    () => (inboxState.userId === sessionUserId ? inboxState.data : EMPTY_INBOX),
    [inboxState, sessionUserId],
  );

  function showActionError(error) {
    const keyByError = {
      insufficientVerifiers: "insufficientVerifiersError",
      publishConsentRequired: "consentRevokedError",
      reportAlreadyActive: "reportChangedError",
      invalidTransition: "reportChangedError",
      reporterCannotVerify: "reporterCannotVote",
    };
    const key = error instanceof Error ? keyByError[error.message] : null;
    toast.error(key ? t(`protocolInbox.${key}`) : t("notices.actionError"));
  }

  function openReportDialog(profile) {
    setEvidenceName("");
    setReportProfile(profile);
  }

  function handleReportDialogChange(open) {
    if (!open && !pendingAction) {
      setReportProfile(null);
      setEvidenceName("");
    }
  }

  async function handleSubmitReport() {
    if (!reportProfile || pendingAction) return;
    setPendingAction(`report:${reportProfile.profileId}`);
    try {
      await memorialRequest("/api/memorial/reports", {
        method: "POST",
        body: JSON.stringify({
          profileId: reportProfile.profileId,
          evidenceName: evidenceName.trim() || null,
        }),
      });
      setReportProfile(null);
      setEvidenceName("");
      toast.success(t("protocolInbox.reportSubmitted"));
      await loadInbox();
    } catch (error) {
      showActionError(error);
    } finally {
      setPendingAction(null);
    }
  }

  async function handleVote(report, decision) {
    if (pendingAction || !report.canVote) return;
    setPendingAction(`${report.profileId}:${decision}`);
    try {
      await memorialRequest("/api/memorial/reports/vote", {
        method: "POST",
        body: JSON.stringify({ profileId: report.profileId, decision }),
      });
      toast.success(t("protocolInbox.voteSaved"));
      await loadInbox();
    } catch (error) {
      showActionError(error);
    } finally {
      setPendingAction(null);
    }
  }

  const hasActions =
    inbox.reportableProfiles.length > 0 || inbox.activeReports.length > 0;

  return {
    inbox,
    hasActions,
    loading,
    loadError,
    pendingAction,
    reportProfile,
    evidenceName,
    setEvidenceName,
    loadInbox,
    openReportDialog,
    handleReportDialogChange,
    handleSubmitReport,
    handleVote,
  };
}
