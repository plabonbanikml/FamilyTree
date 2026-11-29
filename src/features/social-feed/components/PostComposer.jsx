"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FeedAvatar } from "@/features/social-feed/components/FeedAvatar";
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_BYTES, canPublishPost } from "@/features/social-feed/utils/feed";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function PostComposer({ author, onPublish }) {
  const t = useTranslations("SocialFeed");
  const inputRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);

  function selectImages(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;
    setError("");
    const invalid = files.find((file) => !ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES);
    if (invalid) {
      setError(!ALLOWED_IMAGE_TYPES.includes(invalid.type) ? t("imageTypeError") : t("imageSizeError"));
      event.target.value = "";
      return;
    }
    setReading(true);
    Promise.all(files.map((file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ src: reader.result, name: file.name });
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }))).then((picked) => setImages((current) => [...current, ...picked])).catch(() => setError(t("imageReadError"))).finally(() => setReading(false));
    event.target.value = "";
  }

  function submit(event) {
    event.preventDefault();
    if (reading || !canPublishPost(content, images)) return;
    onPublish(content, images);
    setContent(""); setImages([]); setError(""); setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="flex items-center gap-3 rounded-xl border bg-card p-3 text-card-foreground sm:p-4">
        <FeedAvatar person={author} />
        <DialogTrigger asChild><button type="button" className="min-h-11 min-w-0 flex-1 rounded-full bg-muted px-4 text-left text-nav text-muted-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">{t("postPlaceholder")}</button></DialogTrigger>
        <DialogTrigger asChild><Button type="button" variant="outline" size="icon" aria-label={t("createPost")}><Plus aria-hidden="true" className="size-5" /></Button></DialogTrigger>
      </div>
      <DialogContent className="max-h-[calc(100svh-2rem)] overflow-y-auto">
        <DialogHeader><DialogTitle>{t("createPost")}</DialogTitle><DialogDescription>{t("familyOnly")}</DialogDescription></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="flex items-center gap-3"><FeedAvatar person={author} /><div><p className="font-semibold" lang="en">{author.name}</p><p className="text-caption text-muted-foreground">{t("familyOnly")}</p></div></div>
          <label className="sr-only" htmlFor="feed-post-content">{t("postLabel")}</label>
          <Textarea id="feed-post-content" value={content} onChange={(event) => setContent(event.target.value)} placeholder={t("postPlaceholder")} maxLength={2000} className="min-h-28 resize-y" />
          {images.length > 0 && <div className={`grid gap-2 ${images.length === 1 ? "grid-cols-1" : "grid-cols-2"}`}>{images.map((image, index) => <div key={`${image.name}-${index}`} className="relative overflow-hidden rounded-lg border bg-muted"><img src={image.src} alt={t("imagePreviewAlt", { name: image.name })} className="max-h-64 w-full object-cover" /><Button type="button" size="icon" variant="secondary" onClick={() => setImages((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={t("removeImage")} className="absolute right-2 top-2"><X aria-hidden="true" className="size-4" /></Button></div>)}</div>}
          {error && <p role="alert" className="text-caption text-destructive">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"><input ref={inputRef} type="file" multiple accept={ALLOWED_IMAGE_TYPES.join(",")} onChange={selectImages} className="sr-only" id="feed-image-input" /><Button type="button" variant="ghost" onClick={() => inputRef.current?.click()}><ImagePlus aria-hidden="true" className="size-4" />{t("addImage")}</Button><Button type="submit" disabled={reading || !canPublishPost(content, images)}>{reading ? t("readingImage") : t("publish")}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
