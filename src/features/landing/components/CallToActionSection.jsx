import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/features/landing/components/Reveal";

export function CallToActionSection() {
  const t = useTranslations("Landing.closing");
  const common = useTranslations("Common");
  return (
    <section aria-labelledby="closing-title" className="relative flex min-h-[26rem] w-full items-center overflow-hidden bg-[#18141c] text-white sm:min-h-[30rem]">
      <Image
        src="/images/editorial/father-child-sunset.jpg"
        alt={t("title")}
        fill
        sizes="100vw"
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#18141c]/90 via-[#18141c]/70 to-[#18141c]/45"
      />
      <div className="relative z-10 mx-auto w-full max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <Reveal className="max-w-2xl">
          <span aria-hidden="true" className="mb-5 block h-1 w-12 rounded-full bg-[#c49a6c]" />
          <h2 id="closing-title" className="text-[clamp(1.85rem,3.8vw,2.85rem)] leading-[1.16] font-bold text-white">
            {t("title")}
          </h2>
          <p className="mt-4 max-w-xl text-body leading-relaxed text-white/85 sm:text-[1.0625rem]">
            {t("description")}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="bg-[#c49a6c] text-[#18141c] hover:bg-[#d5ae82]">
              <Link href="/register">{common("getStarted")}</Link>
            </Button>
            <p className="text-caption text-white/70">{t("note")}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
