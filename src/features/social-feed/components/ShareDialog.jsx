"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function ShareDialog({ post, onShare }) {
  const t = useTranslations("SocialFeed");
  const [open, setOpen] = useState(false);
  const [caption, setCaption] = useState("");

  function submit(event) {
    event.preventDefault();
    onShare(post, caption);
    setCaption("");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button type="button" variant="ghost" size="sm" className="h-9 shrink-0 rounded-lg whitespace-nowrap"><Share2 aria-hidden="true" className="size-4" />{t("share")}</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{t("shareTitle")}</DialogTitle><DialogDescription>{t("shareDescription")}</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2 rounded-lg border bg-muted p-3 text-caption">
            <div className="flex items-center gap-2"><FeedAvatar person={post.kind === "share" ? post.original.author : post.author} className="size-8" /><span className="font-semibold" lang="en">{post.kind === "share" ? post.original.author.name : post.author.name}</span></div>
            <p className="line-clamp-4 whitespace-pre-wrap break-words">{post.kind === "share" ? post.original.content || t("imagePost") : post.content || t("imagePost")}</p>
            {(post.kind === "share" ? (post.original.images || (post.original.image ? [post.original.image] : [])) : (post.images || (post.image ? [post.image] : []))).slice(0, 1).map((image) => <div key={image.src} className="relative h-40 w-full overflow-hidden rounded-md"><Image src={image.src} alt={image.name || t("postImage")} fill sizes="400px" className="object-cover" unoptimized={image.src.startsWith("data:") || image.src.startsWith("blob:")} /></div>)}
          </div>
          <label htmlFor={`share-caption-${post.id}`} className="text-sm font-medium">{t("captionOptional")}</label>
          <Textarea id={`share-caption-${post.id}`} value={caption} onChange={(event) => setCaption(event.target.value)} maxLength={1000} placeholder={t("captionPlaceholder")} />
          <DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button type="submit">{t("shareToProfile")}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
