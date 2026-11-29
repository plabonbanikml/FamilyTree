import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { FAMILY_MEMBERS } from "@/features/landing/content";
import { useTranslations } from "next-intl";

const positions = {
  "first-left": "left-[28%] top-[10%]",
  "first-right": "left-[72%] top-[10%]",
  "second-left": "left-[32%] top-[41%]",
  "second-right": "left-[68%] top-[41%]",
  "third-left": "left-[18%] top-[69%]",
  "third-center": "left-[50%] top-[69%]",
  "third-right": "left-[82%] top-[69%]",
};

export function FamilyTreeIllustration() {
  const t = useTranslations("Landing.tree");
  return (
    <figure className="min-w-0" aria-label={t("ariaLabel")}>
      <div className="relative mx-auto h-[26rem] w-full max-w-6xl overflow-hidden rounded-xl border border-border bg-background sm:h-[30rem] lg:h-[32rem]">
        <div className="absolute inset-x-4 top-4 z-20 flex items-center justify-between gap-2 sm:inset-x-8 sm:top-7">
          <span className="text-caption font-semibold text-primary">{t("eyebrow")}</span>
          <span className="rounded-full border bg-card px-3 py-1 text-timestamp text-muted-foreground">{t("generations")}</span>
        </div>
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full text-primary/40"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.36"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M28 29 V34 H72 V29 M50 34 V37 H32 V41" />
          <path d="M32 59 V64 H68 V59 M50 64 V68 H18 V69 M50 68 H82 V69 M50 68 V69" />
          <circle cx="50" cy="34" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="50" cy="68" r="0.8" fill="currentColor" stroke="none" />
        </svg>
        {FAMILY_MEMBERS.map((member) => (
          <div
            key={member.name}
            className={`absolute z-10 flex w-[28%] max-w-36 -translate-x-1/2 flex-col items-center rounded-lg border bg-card px-1.5 py-2 text-center shadow-sm sm:w-36 sm:py-3 ${positions[`${member.generation}-${member.position}`]}`}
          >
            <Avatar className="size-9 sm:size-11" aria-hidden="true">
              <AvatarFallback className="bg-primary-soft text-caption font-semibold text-primary">
                {member.initials}
              </AvatarFallback>
            </Avatar>
            <span lang="en" className="mt-2 w-full text-[0.75rem] leading-tight font-semibold text-foreground sm:text-caption">
              {member.name}
            </span>
            <span className="mt-1 text-timestamp leading-tight text-muted-foreground">
              {t(`roles.${member.roleKey}`)}
            </span>
          </div>
        ))}
        <div className="absolute inset-x-4 bottom-3 flex items-center justify-center gap-2 border-t pt-2 text-caption text-muted-foreground sm:inset-x-8 sm:bottom-5 sm:pt-3">
          <span aria-hidden="true" className="size-2 rounded-full bg-brand-accent" />
          {t("connections")}
        </div>
      </div>
      <figcaption className="mt-3 text-center text-caption text-muted-foreground">
        {t("caption")}
      </figcaption>
    </figure>
  );
}
