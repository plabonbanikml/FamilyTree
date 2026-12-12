"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  Film,
  HeadphoneOff,
  Headphones,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  SendHorizontal,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function extractYoutubeId(raw) {
  if (!raw) return null;
  const trimmed = raw.trim();
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (shortMatch) return shortMatch[1];
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch) return watchMatch[1];
  const embedMatch = trimmed.match(/embed\/([a-zA-Z0-9_-]{6,})/);
  if (embedMatch) return embedMatch[1];
  return null;
}

export function LiveRoomStage({ room, onSendMessage, overlayOpen = false }) {
  const t = useTranslations("Messaging");

  const [inVoice, setInVoice] = useState(true);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [videoInput, setVideoInput] = useState("");
  const [videoId, setVideoId] = useState(room.videoId || "PM79Epw_cp8");
  const [chatDraft, setChatDraft] = useState("");

  const participants = room.voiceMembers || [
    { id: "v1", name: "Amina", avatar: "/images/family/Aysha_foyez_gen2.jpg", speaking: true },
    { id: "v2", name: "Tariq", avatar: "/images/family/Humayun_ahmed_gen3.jpg", speaking: false },
    { id: "v3", name: "Nuhash", avatar: "/images/family/Nuhash_humayun_gen4.png", speaking: false },
  ];

  function handleLoadVideo(event) {
    event.preventDefault();
    const parsed = extractYoutubeId(videoInput);
    if (!parsed) {
      toast.error(t("living.rooms.invalidUrl"));
      return;
    }
    setVideoId(parsed);
    setVideoInput("");
    toast.success(t("living.rooms.videoSynced"));
  }

  function handleSendChat(event) {
    event.preventDefault();
    if (!chatDraft.trim()) return;
    onSendMessage(chatDraft.trim());
    setChatDraft("");
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
      {/* Live Room Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-secondary-surface/50 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            {room.roomMode === "cinema" ? (
              <Film aria-hidden="true" className="size-5" />
            ) : (
              <Radio aria-hidden="true" className="size-5" />
            )}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-nav font-semibold text-foreground">
                {room.name}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[0.68rem] font-semibold text-emerald-700 dark:text-emerald-400">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                {t("living.rooms.liveBadge")}
              </span>
            </div>
            <p className="text-timestamp text-muted-foreground">
              {room.roomMode === "cinema"
                ? t("living.rooms.cinemaSubtitle")
                : t("living.rooms.voiceSubtitle")}
            </p>
          </div>
        </div>

        {/* Discord-style Voice Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {inVoice ? (
            <>
              <Button
                type="button"
                size="sm"
                variant={muted ? "destructive" : "outline"}
                className="h-9 rounded-xl"
                onClick={() => setMuted((v) => !v)}
              >
                {muted ? (
                  <MicOff aria-hidden="true" className="size-4" />
                ) : (
                  <Mic aria-hidden="true" className="size-4 text-emerald-600" />
                )}
                {muted ? t("living.rooms.unmute") : t("living.rooms.mute")}
              </Button>

              <Button
                type="button"
                size="icon"
                variant={deafened ? "secondary" : "outline"}
                className="size-9 rounded-xl"
                onClick={() => setDeafened((v) => !v)}
                aria-label={t("living.rooms.deafen")}
                aria-pressed={deafened}
                title={t("living.rooms.deafen")}
              >
                {deafened ? (
                  <HeadphoneOff aria-hidden="true" className="size-4 text-destructive" />
                ) : (
                  <Headphones aria-hidden="true" className="size-4" />
                )}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="h-9 rounded-xl"
                onClick={() => {
                  setInVoice(false);
                  toast.info(t("living.rooms.leftVoice"));
                }}
              >
                <PhoneOff aria-hidden="true" className="size-4" />
                {t("living.rooms.leave")}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="sm"
              className="h-9 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={() => {
                setInVoice(true);
                setMuted(false);
                toast.success(t("living.rooms.joinedVoice"));
              }}
            >
              <PhoneCall aria-hidden="true" className="size-4" />
              {t("living.rooms.joinVoice")}
            </Button>
          )}
        </div>
      </header>

      {/* Main Split: Left Cinema/Voice Stage + Right Live Room Chat */}
      <div className="grid min-h-[26rem] xl:grid-cols-[minmax(0,1.45fr)_19rem]">
        {/* Left Stage */}
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 bg-background/50 p-5 xl:border-b-0 xl:border-r">
          {room.roomMode === "cinema" ? (
            <div className="space-y-3">
              <div className="relative z-0 isolate aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black shadow-sm">
                {!overlayOpen && (
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
                    title={room.name}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="size-full border-0"
                  />
                )}
              </div>

              <form onSubmit={handleLoadVideo} className="flex flex-wrap gap-2">
                <Input
                  value={videoInput}
                  onChange={(e) => setVideoInput(e.target.value)}
                  placeholder={t("living.rooms.youtubePlaceholder")}
                  className="h-9 min-w-[140px] flex-1 rounded-xl bg-surface text-caption"
                />
                <Button type="submit" size="sm" variant="outline" className="h-9 rounded-xl">
                  <Film aria-hidden="true" className="size-3.5" />
                  {t("living.rooms.watchTogether")}
                </Button>
              </form>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-primary/25 bg-primary-soft/25 p-6 text-center">
              <Volume2 className="size-8 text-primary" />
              <p className="mt-2 text-nav font-semibold text-foreground">
                {t("living.rooms.voiceStageTitle")}
              </p>
              <p className="mt-1 max-w-sm text-caption text-muted-foreground">
                {t("living.rooms.voiceStageDesc")}
              </p>
            </div>
          )}

          {/* Voice Participants Strip (Discord Speaking Rings) */}
          <div className="space-y-2 border-t border-border/75 pt-3">
            <p className="text-timestamp font-semibold text-muted-foreground">
              {t("living.rooms.inVoiceCount", {
                count: participants.length + (inVoice ? 1 : 0),
              })}
            </p>
            <div className="flex flex-wrap gap-3">
              {inVoice && (
                <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary-soft/45 px-3 py-1.5">
                  <span
                    className={`flex size-7 items-center justify-center rounded-full text-[0.7rem] font-bold ${
                      !muted
                        ? "bg-emerald-600 text-white ring-2 ring-emerald-500/40"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    DU
                  </span>
                  <span className="text-caption font-semibold text-foreground">
                    {t("living.rooms.you")}
                  </span>
                  {muted && <MicOff aria-hidden="true" className="size-3 text-destructive" />}
                </div>
              )}

              {participants.map((member) => (
                <div
                  key={member.id}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${
                    member.speaking
                      ? "border-emerald-500/45 bg-emerald-500/10"
                      : "border-border bg-surface"
                  }`}
                >
                  <div
                    className={`relative size-7 overflow-hidden rounded-full ${
                      member.speaking ? "ring-2 ring-emerald-500" : ""
                    }`}
                  >
                    <Image
                      src={member.avatar}
                      alt={member.name}
                      fill
                      sizes="28px"
                      className="object-cover"
                    />
                  </div>
                  <span className="text-caption font-medium text-foreground">
                    {member.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Live Room Chat */}
        <div className="flex flex-col bg-surface">
          <div className="border-b border-border/75 px-4 py-2.5">
            <p className="text-timestamp font-semibold text-muted-foreground">
              {t("living.rooms.liveChatTitle")}
            </p>
          </div>
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {room.messages.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl bg-secondary-surface/75 px-3 py-2 text-caption"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-timestamp font-semibold text-foreground">
                    {msg.sender}
                  </span>
                  <span className="text-[0.65rem] text-muted-foreground">
                    {msg.time}
                  </span>
                </div>
                <p className="mt-0.5 text-caption text-foreground/90">
                  {msg.body}
                </p>
              </div>
            ))}
          </div>
          <form
            onSubmit={handleSendChat}
            className="flex items-center gap-1.5 border-t border-border/75 p-3"
          >
            <Input
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder={t("living.rooms.chatPlaceholder")}
              className="h-9 flex-1 rounded-xl bg-secondary-surface/70 text-caption"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!chatDraft.trim()}
              className="size-9 shrink-0 rounded-xl"
              aria-label={t("living.send")}
            >
              <SendHorizontal aria-hidden="true" className="size-3.5" />
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
