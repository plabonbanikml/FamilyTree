"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  SendHorizontal,
  ShieldCheck,
  Video,
  VideoOff,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "@/components/shared/MemberAvatar";
import { useWebRtcRoom } from "@/features/messaging/hooks/useWebRtcRoom";

function MediaStreamTile({ stream, label, avatarName = null, muted = false, audioOnly = false }) {
  const ref = useRef(null);
  const cleanAvatarName = avatarName || String(label || "").replace(/\s*\([^)]*\)\s*$/, "").trim() || label;

  useEffect(() => {
    if (ref.current && stream) {
      ref.current.srcObject = stream;
    }
  }, [stream]);

  if (audioOnly) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
        <audio ref={ref} autoPlay playsInline muted={muted} />
        <MemberAvatar person={{ name: cleanAvatarName }} className="size-9" sizes="36px" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-caption font-semibold text-foreground">
            {label}
          </p>
          <p className="inline-flex items-center gap-1 text-[0.68rem] text-success">
            <Volume2 aria-hidden="true" className="size-3" />
            WebRTC
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-foreground/95 shadow-xs">
      <video
        ref={ref}
        autoPlay
        playsInline
        muted={muted}
        className="size-full object-cover"
      />
      <span className="absolute bottom-2 left-2 rounded-full bg-background/85 px-2.5 py-0.5 text-[0.68rem] font-semibold text-foreground backdrop-blur-xs">
        {label}
      </span>
    </div>
  );
}

export function LiveRoomStage({
  room,
  messages = [],
  currentUser,
  onSendMessage,
}) {
  const t = useTranslations("Messaging");
  const format = useFormatter();
  const [chatDraft, setChatDraft] = useState("");

  const roomName = room?.title || room?.name || t("living.actions.rooms");
  const myId = currentUser?.id || null;
  const myName = currentUser?.name || t("living.rooms.you");
  const isVideoMode = room?.roomMode === "video" || room?.roomMode === "cinema";

  const rtc = useWebRtcRoom({ roomId: room?.id, myUserId: myId });
  const remoteEntries = Object.entries(rtc.remoteStreams);

  function handleSendChat(event) {
    event.preventDefault();
    if (!chatDraft.trim()) return;
    onSendMessage?.(chatDraft.trim());
    setChatDraft("");
  }

  const localHasVideo =
    rtc.localStream && rtc.localStream.getVideoTracks().some((tr) => tr.enabled);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
      {/* Live Room Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-secondary-surface/50 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            {isVideoMode ? (
              <Video aria-hidden="true" className="size-5" />
            ) : (
              <Radio aria-hidden="true" className="size-5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-nav font-semibold text-foreground">
                {roomName}
              </h2>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[0.68rem] font-semibold text-success whitespace-nowrap">
                <span className="size-1.5 rounded-full bg-success" />
                {rtc.joined
                  ? t("living.rooms.connectedBadge")
                  : t("living.rooms.liveBadge")}
              </span>
            </div>
            <p className="text-timestamp text-muted-foreground">
              {isVideoMode
                ? t("living.rooms.videoSubtitle")
                : t("living.rooms.voiceSubtitle")}
            </p>
          </div>
        </div>

        {/* WebRTC Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          {rtc.joined ? (
            <>
              <Button
                type="button"
                size="sm"
                variant={rtc.audioEnabled ? "outline" : "destructive"}
                className="h-9 rounded-xl"
                onClick={rtc.toggleAudio}
              >
                {rtc.audioEnabled ? (
                  <Mic aria-hidden="true" className="size-4 text-success" />
                ) : (
                  <MicOff aria-hidden="true" className="size-4" />
                )}
                {rtc.audioEnabled ? t("living.rooms.mute") : t("living.rooms.unmute")}
              </Button>

              <Button
                type="button"
                size="sm"
                variant={rtc.videoEnabled ? "outline" : "secondary"}
                className="h-9 rounded-xl"
                onClick={rtc.toggleVideo}
              >
                {rtc.videoEnabled ? (
                  <Video aria-hidden="true" className="size-4 text-primary" />
                ) : (
                  <VideoOff aria-hidden="true" className="size-4" />
                )}
                {rtc.videoEnabled
                  ? t("living.rooms.cameraOff")
                  : t("living.rooms.cameraOn")}
              </Button>

              <Button
                type="button"
                size="sm"
                variant="destructive"
                className="h-9 rounded-xl"
                onClick={rtc.leave}
              >
                <PhoneOff aria-hidden="true" className="size-4" />
                {t("living.rooms.leave")}
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                size="sm"
                disabled={rtc.joining}
                className="h-9 rounded-xl bg-success text-white hover:bg-success/90"
                onClick={() => rtc.join({ withVideo: false })}
              >
                {rtc.joining ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <PhoneCall aria-hidden="true" className="size-4" />
                )}
                {t("living.rooms.joinVoice")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={rtc.joining}
                className="h-9 rounded-xl"
                onClick={() => rtc.join({ withVideo: true })}
              >
                <Video aria-hidden="true" className="size-4 text-primary" />
                {t("living.rooms.joinVideo")}
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Main Split: Left WebRTC Stage + Right Live Room Chat */}
      <div className="grid min-h-[26rem] xl:grid-cols-[minmax(0,1.4fr)_20rem]">
        {/* Left WebRTC Stage */}
        <div className="flex flex-col justify-between gap-4 border-b border-border/80 bg-background/50 p-4 sm:p-5 xl:border-b-0 xl:border-r">
          <div className="space-y-3">
            {/* Self-hosted signaling & TURN honesty banner */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-secondary-surface/60 px-3 py-2 text-[0.72rem] text-muted-foreground">
              {rtc.iceStatus.turnConfigured ? (
                <>
                  <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0 text-success" />
                  <span>{t("living.rooms.turnReadyNote")}</span>
                </>
              ) : (
                <>
                  <AlertTriangle aria-hidden="true" className="size-3.5 shrink-0 text-warning" />
                  <span>{t("living.rooms.directLanOnlyNote")}</span>
                </>
              )}
            </div>

            {rtc.errorKey && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-caption text-destructive"
              >
                {t(rtc.errorKey)}
              </div>
            )}

            {rtc.joined ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <MediaStreamTile
                  stream={rtc.localStream}
                  label={`${myName} (${t("living.rooms.you")})`}
                  avatarName={myName}
                  muted
                  audioOnly={!localHasVideo}
                />
                {remoteEntries.map(([peerId, stream]) => {
                  const info = rtc.peers.find((p) => p.userId === peerId);
                  const hasRemoteVideo = stream
                    .getVideoTracks()
                    .some((tr) => tr.enabled);
                  return (
                    <MediaStreamTile
                      key={peerId}
                      stream={stream}
                      label={info?.name || t("living.rooms.familyMember")}
                      audioOnly={!hasRemoteVideo}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-primary/25 bg-primary-soft/20 p-6 text-center">
                {isVideoMode ? (
                  <Video aria-hidden="true" className="size-9 text-primary" />
                ) : (
                  <Volume2 aria-hidden="true" className="size-9 text-primary" />
                )}
                <p className="mt-2.5 text-nav font-semibold text-foreground">
                  {t("living.rooms.webrtcStageTitle")}
                </p>
                <p className="mt-1 max-w-sm text-caption text-muted-foreground">
                  {t("living.rooms.webrtcStageDesc")}
                </p>
              </div>
            )}
          </div>

          {/* Active Peers Strip */}
          <div className="space-y-2 border-t border-border/75 pt-3">
            <p className="text-timestamp font-semibold text-muted-foreground">
              {t("living.rooms.inVoiceCount", {
                count: format.number(rtc.peers.length),
              })}
            </p>
            {rtc.peers.length === 0 ? (
              <p className="text-[0.72rem] text-muted-foreground">
                {t("living.rooms.noActivePeers")}
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {rtc.peers.map((peer) => {
                  const isMe = peer.userId === myId;
                  return (
                    <div
                      key={peer.userId}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 ${
                        isMe
                          ? "border-primary/30 bg-primary-soft/45"
                          : "border-border bg-surface"
                      }`}
                    >
                      <MemberAvatar
                        person={{ name: peer.name }}
                        className={`size-7 text-[0.68rem] ${
                          peer.audioEnabled ? "ring-2 ring-success/50" : ""
                        }`}
                        sizes="28px"
                      />
                      <span className="text-caption font-medium text-foreground">
                        {isMe ? t("living.rooms.you") : peer.name}
                      </span>
                      {!peer.audioEnabled && (
                        <MicOff
                          aria-hidden="true"
                          className="size-3 text-destructive"
                        />
                      )}
                      {peer.videoEnabled && (
                        <Video
                          aria-hidden="true"
                          className="size-3 text-primary"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Live Room Chat */}
        <div className="flex h-[24rem] flex-col bg-card xl:h-auto xl:min-h-[26rem] xl:max-h-[34rem]">
          <div className="border-b border-border/75 px-4 py-2.5">
            <p className="text-timestamp font-semibold text-muted-foreground">
              {t("living.rooms.liveChatTitle")}
            </p>
          </div>
          <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3.5">
            {messages.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-secondary-surface/40 p-4 text-center text-timestamp text-muted-foreground">
                {t("living.rooms.emptyChat")}
              </p>
            ) : (
              messages.map((msg) => {
                const senderName =
                  msg.sender?.displayName || msg.sender || myName;
                const timeLabel = msg.createdAt
                  ? format.dateTime(new Date(msg.createdAt), "time")
                  : msg.time || "";
                return (
                  <div
                    key={msg.id}
                    className="rounded-xl bg-secondary-surface/80 px-3 py-2 text-caption"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-timestamp font-semibold text-foreground">
                        {senderName}
                      </span>
                      {timeLabel && (
                        <span className="shrink-0 text-[0.65rem] text-muted-foreground">
                          {timeLabel}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 break-words text-caption text-foreground/90">
                      {msg.deletedAt ? t("messageDeleted") : msg.body}
                    </p>
                  </div>
                );
              })
            )}
          </div>
          <form
            onSubmit={handleSendChat}
            className="flex shrink-0 items-center gap-1.5 border-t border-border/75 p-3"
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
