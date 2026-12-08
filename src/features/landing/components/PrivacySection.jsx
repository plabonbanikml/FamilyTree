import { LockKeyhole, UserRoundCheck, UsersRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Reveal } from "@/features/landing/components/Reveal";

const PRINCIPLES = [
  { icon: UserRoundCheck, key: "consent" },
  { icon: UsersRound, key: "control" },
  { icon: LockKeyhole, key: "boundaries" },
];

const MATRIX_ROWS = ["public", "qr", "connected", "beneficiary"];

export function PrivacySection() {
  const t = useTranslations("Landing.privacy");
  return (
    <section id="privacy" aria-labelledby="privacy-title" className="scroll-mt-8 bg-background">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <Reveal>
            <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-brand-accent-foreground">
              <span aria-hidden="true" className="h-px w-8 bg-brand-accent" />
              {t("eyebrow")}
            </p>
            <h2 id="privacy-title" className="text-[clamp(1.75rem,3.2vw,2.35rem)] leading-[1.2] font-bold text-foreground">
              {t("title")}
            </h2>
            <p className="mt-4 max-w-lg text-body leading-relaxed text-muted-foreground">
              {t("description")}
            </p>
            <p className="mt-4 text-caption text-muted-foreground">{t("note")}</p>
          </Reveal>

          <Reveal delay={100} className="divide-y border-y">
            {PRINCIPLES.map(({ icon: Icon, key }) => (
              <div key={key} className="flex items-start gap-4 py-6">
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h3 className="text-card-heading font-semibold text-foreground">{t(`${key}Title`)}</h3>
                  <p className="mt-1.5 text-nav leading-relaxed text-muted-foreground">{t(`${key}Description`)}</p>
                </div>
              </div>
            ))}
          </Reveal>
        </div>

        <Reveal delay={140} className="mt-12 overflow-hidden rounded-2xl border bg-surface">
          <div className="border-b bg-secondary-surface/60 px-5 py-3.5 sm:px-6">
            <p className="text-caption font-semibold text-primary">{t("matrix.title")}</p>
          </div>
          <div className="divide-y">
            {MATRIX_ROWS.map((row) => (
              <div
                key={row}
                className="grid gap-2 px-5 py-4 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)_auto] sm:items-center sm:gap-4 sm:px-6"
              >
                <p className="text-nav font-semibold text-foreground">{t(`matrix.rows.${row}.who`)}</p>
                <p className="text-caption text-muted-foreground">{t(`matrix.rows.${row}.access`)}</p>
                <span
                  className={`inline-flex w-fit rounded-full px-3 py-1 text-timestamp font-semibold ${
                    row === "public"
                      ? "bg-danger-soft text-danger"
                      : "bg-primary-soft text-primary"
                  }`}
                >
                  {t(`matrix.rows.${row}.level`)}
                </span>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
