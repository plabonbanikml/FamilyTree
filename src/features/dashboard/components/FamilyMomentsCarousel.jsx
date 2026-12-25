"use client";

import { useState } from "react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Newspaper,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";

export function FamilyMomentsCarousel({ posts = [] }) {
  const t = useTranslations("Dashboard");
  const nav = useTranslations("AppNav");
  const format = useFormatter();

  const [offset, setOffset] = useState(0);
  const safePosts = Array.isArray(posts) ? posts : [];
  const maxOffset = Math.max(0, safePosts.length - 3);
  const visible = safePosts.slice(offset, offset + 3);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-section font-semibold tracking-tight text-foreground">
          {t("feed.previewHeading")}
        </h2>

        <div className="flex items-center gap-1.5">
          {safePosts.length > 3 && (
            <>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={offset === 0}
                className="size-8 rounded-lg"
                onClick={() => setOffset((curr) => Math.max(0, curr - 1))}
                aria-label={t("feed.prevMoment")}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={offset >= maxOffset}
                className="size-8 rounded-lg"
                onClick={() =>
                  setOffset((curr) => Math.min(maxOffset, curr + 1))
                }
                aria-label={t("feed.nextMoment")}
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </>
          )}
          <Link
            href="/social-feed"
            className="ml-2 inline-flex items-center gap-1 text-caption font-semibold text-primary hover:underline"
          >
            {nav("socialFeed")}
            <ArrowUpRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-dashed border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Newspaper aria-hidden="true" className="size-5" />
            </span>
            <div>
              <p className="text-nav font-semibold text-foreground">
                {t("feed.emptyTitle")}
              </p>
              <p className="text-caption text-muted-foreground">
                {t("feed.emptyDescription")}
              </p>
            </div>
          </div>
          <Button asChild size="sm" variant="outline" className="rounded-xl">
            <Link href="/social-feed">
              {t("feed.shareFirstButton")}
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {visible.map((post) => {
            const photoSrc = post.image?.src || post.images?.[0]?.src || null;
            return (
              <Link
                key={post.id}
                href="/social-feed"
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                {photoSrc && (
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-secondary-surface">
                    <Image
                      src={photoSrc}
                      alt={post.author?.name || ""}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 100vw, 380px"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-4">
                  <p className="line-clamp-3 text-caption leading-relaxed text-foreground">
                    {post.content}
                  </p>

                  <div className="mt-4 flex items-center gap-2.5 border-t border-border/70 pt-3">
                    <MemberAvatar
                      person={post.author}
                      className="size-7 text-[0.65rem]"
                      sizes="28px"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-timestamp font-semibold text-foreground">
                        {post.author?.name}
                      </p>
                      <p className="text-[0.7rem] text-muted-foreground">
                        {format.dateTime(new Date(post.createdAt), "short")}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {visible.length > 0 && (
        <div className="flex justify-center pt-1">
          <Button
            asChild
            variant="outline"
            className="min-h-10 rounded-xl border-border bg-card px-6 font-semibold shadow-xs hover:border-primary/50 hover:bg-primary-soft/35"
          >
            <Link href="/social-feed">
              {t("feed.seeMoreButton")}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
