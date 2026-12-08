"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ImagePlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VerifiedBadge } from "@/features/social-feed/components/VerifiedBadge";

const INITIAL_STORIES = [
  {
    id: "igs-1",
    name: "Amina",
    fullName: "Amina Rahman",
    badge: "golden",
    avatar: "/images/family/Aysha_foyez_gen2.jpg",
    photo: "/images/editorial/festival-lights.jpg",
    captionKey: "igStories.captions.festival",
    timeAgo: "2h",
  },
  {
    id: "igs-2",
    name: "Tariq",
    fullName: "Tariq Rahman",
    badge: "golden",
    avatar: "/images/family/Humayun_ahmed_gen3.jpg",
    photo: "/images/editorial/multigen-garden.avif",
    captionKey: "igStories.captions.garden",
    timeAgo: "4h",
  },
  {
    id: "igs-3",
    name: "Rafiq",
    fullName: "Rafiq Hasan",
    badge: "golden",
    avatar: "/images/family/Ahsan_Habib_gen3.jpg",
    photo: "/images/editorial/beach-family.jpg",
    captionKey: "igStories.captions.beach",
    timeAgo: "5h",
  },
  {
    id: "igs-4",
    name: "Farah",
    fullName: "Farah Karim",
    badge: "blue",
    avatar: "/images/family/Guliketin_gen3.png",
    photo: "/images/editorial/birthday-candles.jpg",
    captionKey: "igStories.captions.birthday",
    timeAgo: "7h",
  },
  {
    id: "igs-5",
    name: "Nuhash",
    fullName: "Nuhash",
    badge: "blue",
    avatar: "/images/family/Nuhash_humayun_gen4.png",
    photo: "/images/editorial/father-child-sunset.jpg",
    captionKey: "igStories.captions.sunset",
    timeAgo: "11h",
  },
  {
    id: "igs-6",
    name: "Jalal",
    fullName: "Jalal Uddin",
    badge: "golden",
    avatar: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg",
    photo: "/images/editorial/vintage-sofa.jpg",
    captionKey: "igStories.captions.sofa",
    timeAgo: "1d",
  },
];

export function InstagramStoriesBar({ author, userTier }) {
  const t = useTranslations("SocialFeed");
  const [stories, setStories] = useState(INITIAL_STORIES);
  const [seenIds, setSeenIds] = useState({});
  const [activeStory, setActiveStory] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [caption, setCaption] = useState("");
  const [photoUrl, setPhotoUrl] = useState(null);
  const blobUrlsRef = useRef([]);

  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);

  function openStory(story) {
    setActiveStory(story);
    setSeenIds((current) => ({ ...current, [story.id]: true }));
  }

  function handlePickStoryFile(event) {
    const file = event.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.push(url);
    setPhotoUrl(url);
    event.target.value = "";
  }

  function handleCreateStory(event) {
    event.preventDefault();
    if (!caption.trim() && !photoUrl) return;
    const next = {
      id: `igs-${Math.random().toString(36).slice(2, 9)}`,
      name: author.name.split(" ")[0],
      fullName: author.name,
      badge: userTier,
      avatar: "/images/family/Humayun_ahmed_gen3.jpg",
      photo: photoUrl || "/images/scenes/hero-family.jpg",
      customCaption: caption.trim() || t("igStories.defaultCaption"),
      timeAgo: t("igStories.justNow"),
    };
    setStories((all) => [next, ...all]);
    setCaption("");
    setPhotoUrl(null);
    setCreateOpen(false);
    toast.success(t("igStories.addedToast"));
  }

  return (
    <>
      <section
        aria-label={t("igStories.sectionLabel")}
        className="rounded-2xl border border-border bg-card px-4 py-3.5 shadow-xs"
      >
        <div className="flex items-start gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Your Story Circle */}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="group flex w-17 shrink-0 flex-col items-center gap-1.5"
          >
            <div className="relative flex size-16 items-center justify-center rounded-full border-2 border-dashed border-primary/45 bg-primary-soft/50 p-0.5 transition-colors group-hover:border-primary">
              <div className="relative size-full overflow-hidden rounded-full">
                <Image
                  src="/images/family/Humayun_ahmed_gen3.jpg"
                  alt={t("igStories.yourStory")}
                  fill
                  sizes="64px"
                  className="object-cover opacity-85"
                />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-xs">
                <Plus aria-hidden="true" className="size-3.5" />
              </span>
            </div>
            <span className="w-full truncate text-center text-[0.72rem] font-medium text-foreground">
              {t("igStories.yourStory")}
            </span>
          </button>

          {/* Instagram-style Circular Family & Verified Friends Rings */}
          {stories.map((story) => {
            const seen = Boolean(seenIds[story.id]);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => openStory(story)}
                className="group flex w-17 shrink-0 flex-col items-center gap-1.5"
              >
                <div
                  className={`relative rounded-full p-[2.5px] transition-transform duration-150 group-hover:scale-[1.03] ${
                    seen
                      ? "bg-border"
                      : "bg-gradient-to-tr from-[#67466f] via-[#b46a9e] to-[#c49a6c]"
                  }`}
                >
                  <div className="relative size-14.5 overflow-hidden rounded-full border-2 border-card bg-muted">
                    <Image
                      src={story.avatar}
                      alt={story.fullName}
                      fill
                      sizes="58px"
                      className="object-cover"
                    />
                  </div>
                </div>
                <span className="w-full truncate text-center text-[0.72rem] font-medium text-muted-foreground group-hover:text-foreground">
                  {story.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Story Viewer Dialog */}
      <Dialog
        open={Boolean(activeStory)}
        onOpenChange={(open) => {
          if (!open) setActiveStory(null);
        }}
      >
        <DialogContent className="overflow-hidden p-0 sm:max-w-md">
          {activeStory && (
            <>
              <div className="relative h-80 w-full bg-black">
                <Image
                  src={activeStory.photo}
                  alt={activeStory.fullName}
                  fill
                  unoptimized={activeStory.photo.startsWith("blob:")}
                  sizes="450px"
                  className="object-cover"
                />
              </div>
              <div className="p-5">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <span className="relative size-8 overflow-hidden rounded-full">
                      <Image
                        src={activeStory.avatar}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-cover"
                      />
                    </span>
                    <span>{activeStory.fullName}</span>
                    <VerifiedBadge tier={activeStory.badge} />
                    <span className="ml-auto text-timestamp font-normal text-muted-foreground">
                      {activeStory.timeAgo}
                    </span>
                  </DialogTitle>
                  <DialogDescription className="pt-2 text-body text-foreground">
                    {activeStory.customCaption || t(activeStory.captionKey)}
                  </DialogDescription>
                </DialogHeader>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Story Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("igStories.addTitle")}</DialogTitle>
            <DialogDescription>{t("igStories.addDescription")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateStory} className="space-y-4">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed bg-secondary-surface/60 p-4 text-caption font-medium text-foreground hover:bg-secondary-surface">
              <ImagePlus aria-hidden="true" className="size-4 text-primary" />
              <span>{t("igStories.choosePhoto")}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handlePickStoryFile}
              />
            </label>
            {photoUrl && (
              <div className="relative h-44 w-full overflow-hidden rounded-xl border">
                <Image
                  src={photoUrl}
                  alt=""
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            )}
            <Input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t("igStories.captionPlaceholder")}
              maxLength={180}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button type="submit">{t("igStories.shareStory")}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
