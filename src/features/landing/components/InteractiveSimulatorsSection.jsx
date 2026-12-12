"use client";

import { useState } from "react";
import { CheckCircle2, LockKeyhole, PhoneCall, QrCode, ShieldAlert, ShieldCheck, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Reveal } from "@/features/landing/components/Reveal";

const VAULT_STEPS = ["locked", "quorum", "split"];

function SampleQrGraphic() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="size-16 shrink-0 rounded-lg border bg-white p-1.5 text-[#18141c]"
      aria-hidden="true"
    >
      <rect x="4" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="4" />
      <rect x="10" y="10" width="6" height="6" fill="currentColor" />
      <rect x="42" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="4" />
      <rect x="48" y="10" width="6" height="6" fill="currentColor" />
      <rect x="4" y="42" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="4" />
      <rect x="10" y="48" width="6" height="6" fill="currentColor" />
      <path
        d="M28 8h6v6h-6zM28 20h6v6h-6zM28 32h12v6H28zM44 28h6v12h-6zM54 32h6v10h-6zM28 46h8v6h-8zM42 46h6v14h-6zM52 50h8v10h-8z"
        fill="currentColor"
      />
    </svg>
  );
}

export function InteractiveSimulatorsSection() {
  const t = useTranslations("Landing.simulators");
  const [qrScanned, setQrScanned] = useState(false);
  const [vaultStep, setVaultStep] = useState("locked");

  return (
    <section id="live-demos" aria-labelledby="live-demos-title" className="scroll-mt-8 bg-[#18141c] text-white">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <Reveal className="max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-[#e5bf91]">
            <span aria-hidden="true" className="h-px w-8 bg-[#c49a6c]" />
            {t("eyebrow")}
          </p>
          <h2 id="live-demos-title" className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.2] font-bold text-white">
            {t("title")}
          </h2>
          <p className="mt-3 max-w-2xl text-body text-white/75">
            {t("description")}
          </p>
        </Reveal>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Simulator 1: Emergency Bridge QR Scan */}
          <Reveal className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#241e29] p-6 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-emergency-soft/90 px-3 py-1 text-timestamp font-semibold text-emergency">
                  <ShieldAlert aria-hidden="true" className="size-3.5" />
                  {t("qr.badge")}
                </span>
                <button
                  type="button"
                  aria-pressed={qrScanned}
                  onClick={() => setQrScanned((scanned) => !scanned)}
                  className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 text-caption font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                    qrScanned
                      ? "bg-[#c49a6c] text-[#18141c] hover:bg-[#d5ae82]"
                      : "border border-white/25 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <QrCode aria-hidden="true" className="size-4" />
                  {qrScanned ? t("qr.resetButton") : t("qr.scanButton")}
                </button>
              </div>

              <h3 className="mt-5 text-section font-semibold text-white">{t("qr.title")}</h3>
              <p className="mt-2 text-caption leading-relaxed text-white/75">{t("qr.description")}</p>

              <div className="mt-6 rounded-xl border border-white/12 bg-[#18141c] p-4 sm:p-5">
                {!qrScanned ? (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    <SampleQrGraphic />
                    <div className="min-w-0 space-y-1.5">
                      <p className="text-caption font-semibold text-[#e5bf91]">{t("qr.cardEyebrow")}</p>
                      <p className="text-nav font-semibold text-white">{t("qr.cardName")}</p>
                      <p className="text-caption text-white/70">{t("qr.cardHint")}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 animate-[heirloom-enter_300ms_ease-out]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                      <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-[#86efac]">
                        <CheckCircle2 aria-hidden="true" className="size-4" />
                        {t("qr.verifiedStatus")}
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-timestamp font-semibold text-[#e5bf91]">
                        {t("qr.bloodGroup")}
                      </span>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
                        <PhoneCall aria-hidden="true" className="size-4 shrink-0 text-[#e5bf91]" />
                        <div className="min-w-0">
                          <p className="text-caption font-semibold text-white">{t("qr.contact1Name")}</p>
                          <p className="text-timestamp text-white/65">{t("qr.contact1Role")}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2.5">
                        <PhoneCall aria-hidden="true" className="size-4 shrink-0 text-[#e5bf91]" />
                        <div className="min-w-0">
                          <p className="text-caption font-semibold text-white">{t("qr.contact2Name")}</p>
                          <p className="text-timestamp text-white/65">{t("qr.contact2Role")}</p>
                        </div>
                      </div>
                    </div>
                    <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-timestamp text-white/75">
                      {t("qr.blockedNote")}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Reveal>

          {/* Simulator 2: Legacy Vault Beneficiary & Credential Split */}
          <Reveal delay={110} className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#241e29] p-6 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-timestamp font-semibold text-[#e5bf91]">
                  <LockKeyhole aria-hidden="true" className="size-3.5" />
                  {t("vault.badge")}
                </span>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t("vault.stepsLabel")}>
                  {VAULT_STEPS.map((step, index) => {
                    const active = vaultStep === step;
                    return (
                      <button
                        key={step}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setVaultStep(step)}
                        className={`min-h-8 rounded-full px-3 text-timestamp font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
                          active
                            ? "bg-[#c49a6c] text-[#18141c]"
                            : "border border-white/20 bg-white/5 text-white/80 hover:bg-white/15"
                        }`}
                      >
                        {index + 1}. {t(`vault.stepButtons.${step}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <h3 className="mt-5 text-section font-semibold text-white">{t("vault.title")}</h3>
              <p className="mt-2 text-caption leading-relaxed text-white/75">{t("vault.description")}</p>

              <div className="mt-6 rounded-xl border border-white/12 bg-[#18141c] p-4 sm:p-5">
                {vaultStep === "locked" && (
                  <div className="space-y-3 animate-[heirloom-enter_300ms_ease-out]">
                    <div className="flex items-center gap-2 text-caption font-semibold text-[#e5bf91]">
                      <LockKeyhole aria-hidden="true" className="size-4" />
                      {t("vault.lockedTitle")}
                    </div>
                    <p className="text-caption text-white/75">{t("vault.lockedBody")}</p>
                    <p className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-timestamp text-white/70">
                      {t("vault.lockedBadge")}
                    </p>
                  </div>
                )}

                {vaultStep === "quorum" && (
                  <div className="space-y-3 animate-[heirloom-enter_300ms_ease-out]">
                    <div className="flex items-center gap-2 text-caption font-semibold text-[#86efac]">
                      <ShieldCheck aria-hidden="true" className="size-4" />
                      {t("vault.quorumTitle")}
                    </div>
                    <p className="text-caption text-white/75">{t("vault.quorumBody")}</p>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-[#193525] px-3 py-1 text-timestamp font-medium text-[#86efac]">
                        {t("vault.quorumCheck1")}
                      </span>
                      <span className="rounded-full bg-[#193525] px-3 py-1 text-timestamp font-medium text-[#86efac]">
                        {t("vault.quorumCheck2")}
                      </span>
                    </div>
                  </div>
                )}

                {vaultStep === "split" && (
                  <div className="space-y-3 animate-[heirloom-enter_300ms_ease-out]">
                    <div className="flex items-center gap-2 text-caption font-semibold text-[#e5bf91]">
                      <UserCheck aria-hidden="true" className="size-4" />
                      {t("vault.splitTitle")}
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                        <p className="text-caption font-semibold text-white">{t("vault.beneficiary1Name")}</p>
                        <p className="mt-1 text-timestamp text-[#e5bf91]">{t("vault.beneficiary1Access")}</p>
                        <p className="mt-1 text-timestamp text-white/65">{t("vault.beneficiary1Scope")}</p>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                        <p className="text-caption font-semibold text-white">{t("vault.beneficiary2Name")}</p>
                        <p className="mt-1 text-timestamp text-[#e5bf91]">{t("vault.beneficiary2Access")}</p>
                        <p className="mt-1 text-timestamp text-white/65">{t("vault.beneficiary2Scope")}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
