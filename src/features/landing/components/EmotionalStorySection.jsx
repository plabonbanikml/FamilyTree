import Image from "next/image";
import { useTranslations } from "next-intl";
import { EMOTIONAL_STORIES } from "@/features/landing/content";
import { Reveal } from "@/features/landing/components/Reveal";

export function EmotionalStorySection() {
  const t = useTranslations("Landing.emotion");

  return (
    <section id="story" aria-labelledby="story-title" className="scroll-mt-8 bg-[#18141c] text-white">
      <div className="mx-auto max-w-[var(--content-max-width)] px-4 py-16 md:px-6 lg:px-8 lg:py-24">
        <Reveal className="max-w-3xl">
          <p className="mb-3 inline-flex items-center gap-3 text-caption font-semibold tracking-wider text-[#e5bf91]">
            <span aria-hidden="true" className="h-px w-8 bg-[#c49a6c]" />
            {t("eyebrow")}
          </p>
          <h2 id="story-title" className="text-[clamp(1.75rem,3.6vw,2.65rem)] leading-[1.2] font-bold text-white">
            {t("title")}
          </h2>
          <p className="mt-4 max-w-2xl text-body leading-relaxed text-white/75">
            {t("description")}
          </p>
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {EMOTIONAL_STORIES.map((story, index) => (
            <Reveal key={story.key} delay={index * 110} className="h-full">
              <article className="group relative flex h-full min-h-[25rem] flex-col justify-end overflow-hidden rounded-2xl bg-[#241e29] sm:min-h-[28rem]">
                <Image
                  src={story.image}
                  alt={t(`cards.${story.key}.imageAlt`)}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className={`object-cover transition-transform duration-500 group-hover:scale-[1.04] ${story.objectPosition || "object-center"}`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#18141c]/95 via-[#18141c]/45 to-transparent"
                />
                <div className="relative z-10 p-6">
                  <p className="text-timestamp font-semibold tracking-wider uppercase text-[#e5bf91]">
                    {t(`cards.${story.key}.tag`)}
                  </p>
                  <h3 className="mt-2 text-section font-semibold leading-snug text-white">
                    {t(`cards.${story.key}.title`)}
                  </h3>
                  <p className="mt-2 text-caption leading-relaxed text-white/80">
                    {t(`cards.${story.key}.body`)}
                  </p>
                  <p className="mt-4 text-timestamp font-medium text-[#e5bf91]/90">
                    {t(`cards.${story.key}.promise`)}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={160}>
          <blockquote className="mt-14 border-l-2 border-[#c49a6c] pl-5 sm:pl-8">
            <p className="max-w-4xl text-[clamp(1.25rem,2.4vw,1.65rem)] leading-relaxed font-medium text-white/95">
              “{t("quote")}”
            </p>
            <footer className="mt-3 text-caption text-white/65">
              {t("quoteNote")}
            </footer>
          </blockquote>
        </Reveal>
      </div>
    </section>
  );
}
