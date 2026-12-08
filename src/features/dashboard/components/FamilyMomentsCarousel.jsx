"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

const POST_AVATARS = {
  "member-amina": "/images/family/Aysha_foyez_gen2.jpg",
  "member-mariam": "/images/family/Fatemabegum_1stgen.jpg",
  "member-tariq": "/images/family/Humayun_ahmed_gen3.jpg",
  "member-nuhash": "/images/family/Nuhash_humayun_gen4.png",
  "member-farah": "/images/family/Guliketin_gen3.png",
  "member-jalal": "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg",
};

const POST_REAL_PHOTOS = {
  "post-2": "/images/editorial/vintage-sofa.jpg",
  "post-1": "/images/editorial/multigen-garden.avif",
};

const EXTRA_MOMENTS = [
  {
    id: "moment-3",
    author: { id: "member-tariq", name: "Tariq Rahman", initials: "TR" },
    createdAt: "2026-11-20T18:15:00+06:00",
    contentKey: "feed.thirdPreviewText",
    photo: "/images/editorial/festival-lights.jpg",
  },
  {
    id: "moment-4",
    author: { id: "member-nuhash", name: "Nuhash", initials: "NH" },
    createdAt: "2026-11-18T17:20:00+06:00",
    contentKey: "stories.beach",
    photo: "/images/editorial/beach-family.jpg",
  },
  {
    id: "moment-5",
    author: { id: "member-farah", name: "Farah Karim", initials: "FK" },
    createdAt: "2026-11-15T20:00:00+06:00",
    contentKey: "stories.birthday",
    photo: "/images/editorial/birthday-candles.jpg",
  },
  {
    id: "moment-6",
    author: { id: "member-jalal", name: "Jalal Uddin", initials: "JU" },
    createdAt: "2026-11-12T17:45:00+06:00",
    contentKey: "stories.sunset",
    photo: "/images/editorial/father-child-sunset.jpg",
  },
];

export function FamilyMomentsCarousel({ posts }) {
  const t = useTranslations("Dashboard");
  const nav = useTranslations("AppNav");
  const format = useFormatter();

  const items = useMemo(() => {
    const merged = [...posts.slice(0, 4), ...EXTRA_MOMENTS];
    return merged.slice(0, 6);
  }, [posts]);

  const count = items.length;
  const doubled = useMemo(() => [...items, ...items], [items]);

  // Start at `count` so decrementing `index` glides one card at a time to the RIGHT seamlessly.
  const [index, setIndex] = useState(count);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const trackRef = useRef(null);

  useEffect(() => {
    if (paused || hovered || count <= 1) return undefined;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return undefined;

    const timer = window.setInterval(() => {
      setAnimate(true);
      setIndex((current) => (current <= 0 ? count - 1 : current - 1));
    }, 3400);
    return () => window.clearInterval(timer);
  }, [paused, hovered, count]);

  function handleTransitionEnd() {
    if (index === 0) {
      setAnimate(false);
      setIndex(count);
    } else if (index >= count * 2 - 3) {
      setAnimate(false);
      setIndex(index - count);
    }
  }

  function stepRight() {
    setAnimate(true);
    setIndex((current) => (current <= 0 ? count - 1 : current - 1));
  }

  function stepLeft() {
    setAnimate(true);
    setIndex((current) => (current >= count ? current + 1 : current + 1));
  }

  // On desktop (md+): 3 cards visible, each card = 1/3 of viewport width (with gap-4 = 16px).
  // Shift percentage per step = 100 / 3 of container width + gap compensation via calc.
  const translateStyle = {
    transform: `translate3d(calc(-${index} * (var(--carousel-step))), 0, 0)`,
    transition: animate
      ? "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)"
      : "none",
  };

  return (
    <section
      className="space-y-4"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-semibold tracking-tight text-foreground">
          {t("feed.previewHeading")}
        </h2>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="size-8 rounded-lg"
            onClick={() => setPaused((v) => !v)}
            aria-label={paused ? t("feed.playCarousel") : t("feed.pauseCarousel")}
            title={paused ? t("feed.playCarousel") : t("feed.pauseCarousel")}
          >
            {paused ? (
              <Play aria-hidden="true" className="size-3.5" />
            ) : (
              <Pause aria-hidden="true" className="size-3.5" />
            )}
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="size-8 rounded-lg"
            onClick={stepRight}
            aria-label={t("feed.prevMoment")}
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            className="size-8 rounded-lg"
            onClick={stepLeft}
            aria-label={t("feed.nextMoment")}
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </Button>
          <Link
            href="/social-feed"
            className="ml-2 inline-flex items-center gap-1 text-caption font-semibold text-primary hover:underline"
          >
            {nav("socialFeed")}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      {/* Sliding Viewport */}
      <div
        className="overflow-hidden [--carousel-step:calc(100%+1rem)] md:[--carousel-step:calc((100%+1rem)/3)]"
      >
        <div
          ref={trackRef}
          onTransitionEnd={handleTransitionEnd}
          style={translateStyle}
          className="flex gap-4 will-change-transform"
        >
          {doubled.map((post, idx) => {
            const avatarSrc = POST_AVATARS[post.author?.id];
            const photoSrc =
              post.photo || POST_REAL_PHOTOS[post.id] || post.image?.src;
            const text = post.contentKey ? t(post.contentKey) : post.content;

            return (
              <Link
                key={`${post.id}-${idx}`}
                href="/social-feed"
                className="group flex w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md md:w-[calc((100%-2rem)/3)]"
              >
                {photoSrc && (
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                    <Image
                      src={photoSrc}
                      alt={post.author?.name || ""}
                      fill
                      unoptimized={
                        photoSrc.startsWith("data:") ||
                        photoSrc.startsWith("blob:")
                      }
                      sizes="(max-width: 768px) 100vw, 380px"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-4">
                  <p className="line-clamp-3 text-caption leading-relaxed text-foreground">
                    {text}
                  </p>

                  <div className="mt-4 flex items-center gap-2.5 border-t border-border/70 pt-3">
                    {avatarSrc ? (
                      <div className="relative size-7 shrink-0 overflow-hidden rounded-full">
                        <Image
                          src={avatarSrc}
                          alt={post.author?.name || ""}
                          fill
                          sizes="28px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <Avatar className="size-7 shrink-0">
                        <AvatarFallback className="bg-primary-soft text-[0.65rem] font-semibold text-primary">
                          {post.author?.initials || "FM"}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-timestamp font-semibold text-foreground">
                        {post.author?.name}
                      </p>
                      <p className="text-[0.7rem] text-muted-foreground">
                        {format.dateTime(new Date(post.createdAt), {
                          month: "short",
                          day: "numeric",
                        })}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="flex justify-center pt-1">
        <Button
          asChild
          variant="outline"
          className="min-h-10 rounded-xl border-border bg-surface px-6 font-semibold shadow-xs hover:border-primary/50 hover:bg-primary-soft/35"
        >
          <Link href="/social-feed">
            {t("feed.seeMoreButton")}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
