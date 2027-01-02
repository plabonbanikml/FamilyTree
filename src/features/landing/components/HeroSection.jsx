import Image from "next/image";
import { ArrowDownRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

const HERO_PILLARS = [
  { key: "tree", href: "/#family-tree-preview" },
  { key: "memories", href: "/#story" },
  { key: "care", href: "/#features" },
  { key: "legacy", href: "/death-vault" },
];

export function HeroSection() {
  const t = useTranslations("Landing.hero");
  const common = useTranslations("Common");
  return (
    <section className="bg-background text-foreground" aria-labelledby="hero-title">
      <div className="relative flex min-h-[min(86svh,46rem)] w-full items-end overflow-hidden bg-[#18141c] text-white">
        <Image
          src="/images/scenes/hero-family.jpg"
          alt={t("headlineFirst")}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[center_28%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#18141c]/90 via-[#18141c]/62 to-[#18141c]/20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#18141c]/95 via-transparent to-[#18141c]/35"
        />

        <div className="relative z-10 mx-auto w-full max-w-[var(--content-max-width)] px-4 pb-8 pt-16 sm:px-6 sm:pb-10 sm:pt-20 lg:px-8 lg:pb-12 lg:pt-22">
          <div className="max-w-3xl">
            <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-[#e5bf91]">
              <span aria-hidden="true" className="h-px w-8 bg-[#c49a6c]" />
              {t("eyebrow")}
            </p>
            <h1 id="hero-title" className="text-[clamp(1.95rem,4vw,3.3rem)] leading-[1.16] font-bold text-white">
              {t("headlineFirst")}
              <span className="mt-1 block text-[#e5bf91]">{t("headlineSecond")}</span>
            </h1>
            <p className="mt-4 max-w-2xl text-body leading-relaxed text-white/85 sm:text-[1.0625rem]">
              {t("description")}
            </p>

            <div className="mt-6 flex flex-col gap-3 min-[400px]:flex-row">
              <Button asChild size="lg" className="bg-[#c49a6c] text-[#18141c] hover:bg-[#d5ae82]">
                <Link href="/register">{common("getStarted")}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/35 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20 hover:text-white"
              >
                <Link href="/#features">{t("exploreFeatures")}</Link>
              </Button>
            </div>
          </div>

          <div className="mt-7 grid gap-4 border-t border-white/15 pt-5 sm:grid-cols-2 lg:grid-cols-4">
            {HERO_PILLARS.map(({ key, href }) => (
              <Link
                key={key}
                href={href}
                className="group flex items-start justify-between gap-2 text-left transition-opacity hover:opacity-100"
              >
                <div className="min-w-0">
                  <p className="text-nav font-semibold text-white transition-colors group-hover:text-[#e5bf91]">
                    {t(`pillars.${key}`)}
                  </p>
                  <p className="mt-0.5 text-caption text-white/70">{t(`pillarHints.${key}`)}</p>
                </div>
                <ArrowDownRight aria-hidden="true" className="mt-1 size-4 shrink-0 text-[#c49a6c] transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
