"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const FAMILY_STORIES = [
  {
    id: "st-1",
    name: "Amina Rahman",
    avatar: "/images/family/Aysha_foyez_gen2.jpg",
    photo: "/images/editorial/festival-lights.jpg",
    captionKey: "stories.festival",
    timeAgo: "2h",
  },
  {
    id: "st-2",
    name: "Tariq Rahman",
    avatar: "/images/family/Humayun_ahmed_gen3.jpg",
    photo: "/images/editorial/multigen-garden.avif",
    captionKey: "stories.garden",
    timeAgo: "4h",
  },
  {
    id: "st-3",
    name: "Nuhash",
    avatar: "/images/family/Nuhash_humayun_gen4.png",
    photo: "/images/editorial/beach-family.jpg",
    captionKey: "stories.beach",
    timeAgo: "6h",
  },
  {
    id: "st-4",
    name: "Farah Karim",
    avatar: "/images/family/Guliketin_gen3.png",
    photo: "/images/editorial/birthday-candles.jpg",
    captionKey: "stories.birthday",
    timeAgo: "9h",
  },
  {
    id: "st-5",
    name: "Jalal Uddin",
    avatar: "/images/family/Muhammed_Zafar_Iqbal_gen3.jpg",
    photo: "/images/editorial/father-child-sunset.jpg",
    captionKey: "stories.sunset",
    timeAgo: "1d",
  },
];

export function FamilyStoriesStrip({ onCreateClick }) {
  const t = useTranslations("Dashboard");
  const [activeStory, setActiveStory] = useState(null);

  return (
    <>
      <section aria-label={t("stories.sectionLabel")} className="relative">
        <div className="flex gap-2.5 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Create Story Card */}
          <button
            type="button"
            onClick={onCreateClick}
            className="group relative flex h-44 w-28 shrink-0 flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_1px_3px_rgba(38,33,42,0.08)] transition-transform duration-150 hover:scale-[1.01] sm:h-48 sm:w-30"
          >
            <div className="relative h-32 w-full overflow-hidden bg-primary-soft">
              <Image
                src="/images/scenes/hero-family.jpg"
                alt=""
                fill
                sizes="120px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="relative flex flex-1 flex-col items-center justify-end bg-surface px-2 pb-2.5 pt-4 text-center">
              <span className="absolute -top-4 flex size-8 items-center justify-center rounded-full border-4 border-surface bg-primary text-primary-foreground shadow-sm">
                <Plus aria-hidden="true" className="size-4" />
              </span>
              <span className="text-timestamp font-semibold text-foreground">
                {t("stories.create")}
              </span>
            </div>
          </button>

          {/* Family Moment Cards */}
          {FAMILY_STORIES.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => setActiveStory(story)}
              className="group relative h-44 w-28 shrink-0 overflow-hidden rounded-2xl bg-muted text-left shadow-[0_1px_3px_rgba(38,33,42,0.08)] transition-transform duration-150 hover:scale-[1.01] sm:h-48 sm:w-30"
            >
              <Image
                src={story.photo}
                alt={story.name}
                fill
                sizes="120px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25"
              />
              <div className="absolute left-2.5 top-2.5 size-9 overflow-hidden rounded-full border-2 border-primary bg-surface shadow-sm">
                <Image
                  src={story.avatar}
                  alt=""
                  fill
                  sizes="36px"
                  className="object-cover"
                />
              </div>
              <span className="absolute bottom-2.5 left-2.5 right-2.5 line-clamp-2 text-timestamp font-semibold leading-tight text-white">
                {story.name}
              </span>
            </button>
          ))}
        </div>
      </section>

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
                  alt={activeStory.name}
                  fill
                  sizes="450px"
                  className="object-cover"
                />
              </div>
              <div className="p-5">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2.5">
                    <span className="relative size-8 overflow-hidden rounded-full">
                      <Image
                        src={activeStory.avatar}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-cover"
                      />
                    </span>
                    <span>{activeStory.name}</span>
                    <span className="text-timestamp font-normal text-muted-foreground">
                      · {activeStory.timeAgo}
                    </span>
                  </DialogTitle>
                  <DialogDescription className="pt-2 text-body text-foreground">
                    {t(activeStory.captionKey)}
                  </DialogDescription>
                </DialogHeader>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
