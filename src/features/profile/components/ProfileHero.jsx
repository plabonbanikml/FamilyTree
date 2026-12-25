"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Camera, MessageCircle, Network, Pencil, QrCode } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { Button } from "@/components/ui/button";

export function ProfileHero({
  isSelf,
  fullName,
  activeProfile,
  myProfile,
  avatarSrc,
  coverSrc,
  onUploadImage,
  onEditClick,
}) {
  const t = useTranslations("Profile");

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      <div className="relative h-36 bg-gradient-to-r from-primary-soft via-secondary-surface to-brand-accent-soft/60 sm:h-44">
        {coverSrc && (
          <Image
            src={coverSrc}
            alt={t("coverAlt")}
            fill
            unoptimized
            sizes="(max-width: 1024px) 100vw, 1152px"
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
        {isSelf && (
          <label className="absolute bottom-3 right-3 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card/90 px-3 text-xs font-semibold text-foreground shadow-sm backdrop-blur-md transition-colors hover:bg-card focus-within:outline-2 focus-within:outline-ring">
            <Camera aria-hidden="true" className="size-3.5 text-primary" />
            {t("changeCover")}
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => onUploadImage("cover", e)}
            />
          </label>
        )}
      </div>

      <div className="px-5 pb-6 sm:px-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 items-end gap-4">
            <div className="relative -mt-12 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-card bg-primary-soft text-section font-semibold text-primary shadow-md sm:size-28">
              <MemberAvatar
                person={{ name: fullName, avatar: avatarSrc }}
                className="size-full rounded-none border-0 text-2xl"
                sizes="112px"
              />
              {isSelf && (
                <label className="absolute inset-0 flex cursor-pointer items-end justify-center bg-black/55 pb-1.5 text-[0.7rem] font-semibold text-white opacity-0 transition-opacity hover:opacity-100 focus-within:opacity-100">
                  {t("changePhoto")}
                  <input
                    className="sr-only"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => onUploadImage("avatar", e)}
                  />
                </label>
              )}
            </div>
            <div className="min-w-0 pb-1">
              <h1 className="break-words text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {fullName || t("familyMember")}
              </h1>
              {activeProfile?.bio && (
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                  {activeProfile.bio}
                </p>
              )}
              {isSelf && myProfile?.email && (
                <p className="mt-0.5 text-timestamp text-muted-foreground">
                  {myProfile.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {isSelf ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-9 gap-1.5 rounded-xl text-xs"
                  onClick={onEditClick}
                >
                  <Pencil aria-hidden="true" className="size-3.5" />
                  {t("editProfile")}
                </Button>
                <Button asChild size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
                  <Link href="/emergency-bridge">
                    <QrCode aria-hidden="true" className="size-3.5 text-destructive" />
                    {t("emergencyQrCard")}
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <Button asChild size="sm" variant="outline" className="h-9 gap-1.5 rounded-xl text-xs">
                  <Link href="/messages">
                    <MessageCircle aria-hidden="true" className="size-3.5" />
                    {t("message")}
                  </Link>
                </Button>
                <Button asChild size="sm" className="h-9 gap-1.5 rounded-xl text-xs">
                  <Link href="/family-tree">
                    <Network aria-hidden="true" className="size-3.5" />
                    {t("viewInTree")}
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
