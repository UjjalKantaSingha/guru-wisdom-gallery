import { ChevronLeft, ChevronRight, Download, MessageCircle, Share2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { useSettings } from "@/hooks/use-settings";
import { usePrefs } from "@/lib/prefs";
import { PostEngagement } from "@/components/PostEngagement";
import { downloadBlob, fetchBlob, shareFile, shareOrCopy, whatsappUrl } from "@/lib/share";
import * as DialogPrimitive from "@radix-ui/react-dialog";

export interface LightboxItem {
  url: string;
  caption_en: string;
  caption_hi: string;
  description_en: string;
  description_hi: string;
  engagementId?: string;
  engagementType?: "post" | "photo_quote";
}

/** Full-screen photo viewer with previous/next, download and share. */
export function PhotoLightbox({
  photos,
  index,
  onIndexChange,
  whatsapp = false,
  alwaysDownload = false,
}: {
  photos: LightboxItem[];
  index: number | null;
  onIndexChange: (i: number | null) => void;
  /** Adds a WhatsApp button next to the general share button. */
  whatsapp?: boolean;
  /** Shows the download button whatever the gallery download setting says. */
  alwaysDownload?: boolean;
}) {
  const { identity, general } = useSettings();
  const { t, pick } = usePrefs();
  const photo = index === null ? undefined : photos[index];
  const caption = photo ? pick(photo.caption_en, photo.caption_hi) : "";
  const description = photo ? pick(photo.description_en, photo.description_hi) : "";

  function step(d: number) {
    if (index === null || photos.length === 0) return;
    onIndexChange((index + d + photos.length) % photos.length);
  }

  async function download() {
    if (!photo) return;
    try {
      const blob = await fetchBlob(photo.url);
      const ext = blob.type.split("/")[1] ?? "jpg";
      downloadBlob(blob, `${identity.appName.replace(/\s+/g, "-").toLowerCase()}-photo.${ext}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Download failed");
    }
  }

  async function share() {
    if (!photo) return;
    const text = [caption, identity.appName].filter(Boolean).join(" \u2014 ");
    try {
      const blob = await fetchBlob(photo.url);
      if (await shareFile(blob, "photo.jpg", text)) return;
    } catch {
      // fall through to sharing the link
    }
    const r = await shareOrCopy(`${text}\n${new URL(photo.url, window.location.origin).toString()}`, identity.appName);
    if (r === "copied") toast.success(t("copied"));
    if (r === "failed") toast.error(t("shareFailed"));
  }

  // Sends the picture itself where the phone allows it (choose WhatsApp in the list that
  // opens); otherwise opens WhatsApp with the title and a link to the picture.
  async function shareWhatsapp() {
    if (!photo) return;
    const text = [caption, identity.appName].filter(Boolean).join(" \u2014 ");
    try {
      const blob = await fetchBlob(photo.url);
      const ext = blob.type.split("/")[1] ?? "jpg";
      if (await shareFile(blob, `photo-quote.${ext}`, text)) return;
    } catch {
      // fall through to the link
    }
    const link = whatsappUrl(`${text}\n${new URL(photo.url, window.location.origin).toString()}`);
    if (!window.open(link, "_blank", "noopener")) window.location.href = link;
  }

  return (
    <Dialog open={photo !== undefined} onOpenChange={(o) => (o ? undefined : onIndexChange(null))}>
      <DialogPortal>
        <DialogOverlay className="bg-black/90" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-50 flex flex-col text-white outline-hidden"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") step(-1);
            if (e.key === "ArrowRight") step(1);
          }}
        >
          <DialogTitle className="sr-only">{caption || t("gallery")}</DialogTitle>
          <DialogDescription className="sr-only">{description || caption || t("gallery")}</DialogDescription>
          <div className="flex items-center justify-end gap-1 p-3">
            {whatsapp ? (
              <Button variant="ghost" size="sm" className="rounded-full border border-white/40 px-3 text-white hover:bg-white/15 hover:text-white" onClick={() => void shareWhatsapp()}>
                <MessageCircle /> {t("whatsapp")}
              </Button>
            ) : null}
            {general.allowPhotoDownload || alwaysDownload ? (
              <Button variant="ghost" size="icon" className="rounded-full text-white hover:bg-white/15 hover:text-white" aria-label={t("download")} onClick={() => void download()}>
                <Download />
              </Button>
            ) : null}
            <Button variant="ghost" size="icon" className="rounded-full text-white hover:bg-white/15 hover:text-white" aria-label={t("share")} onClick={() => void share()}>
              <Share2 />
            </Button>
            <DialogClose asChild>
              <Button variant="ghost" size="icon" className="rounded-full text-white hover:bg-white/15 hover:text-white" aria-label="Close">
                <X />
              </Button>
            </DialogClose>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
            {photo ? <img src={photo.url} alt={caption} className="max-h-full max-w-full rounded-lg object-contain" /> : null}
            {photos.length > 1 ? (
              <>
                <Button variant="ghost" size="icon-lg" className="absolute left-2 rounded-full bg-black/40 text-white hover:bg-black/60 hover:text-white" aria-label={t("previous")} onClick={() => step(-1)}>
                  <ChevronLeft />
                </Button>
                <Button variant="ghost" size="icon-lg" className="absolute right-2 rounded-full bg-black/40 text-white hover:bg-black/60 hover:text-white" aria-label={t("next")} onClick={() => step(1)}>
                  <ChevronRight />
                </Button>
              </>
            ) : null}
          </div>
          <div className="min-h-16 px-5 py-4 text-center">
            {caption ? <p className="font-display text-xl">{caption}</p> : null}
            {description ? <p className="mx-auto mt-1 max-w-2xl text-sm text-white/75">{description}</p> : null}
            {photo?.engagementId && photo.engagementType ? (
              <div className="mx-auto mt-3 max-w-2xl">
                <PostEngagement contentType={photo.engagementType} contentId={photo.engagementId} dark />
              </div>
            ) : null}
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
