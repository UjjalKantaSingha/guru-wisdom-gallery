import { Play } from "lucide-react";
import { useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Video } from "@/lib/data";
import { usePrefs } from "@/lib/prefs";
import { youtubeId, youtubeThumb } from "@/lib/youtube";

export function VideoCard({ video }: { video: Video }) {
  const { t, pick } = usePrefs();
  const [open, setOpen] = useState(false);
  const id = youtubeId(video.youtube_url);
  const uploaded = Boolean(video.video_url);
  const title = pick(video.title_en, video.title_hi);
  const description = pick(video.description_en, video.description_hi);
  const thumbnail = video.thumbnail_url || (id ? youtubeThumb(id) : "");

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (id || uploaded) setOpen(true);
          else if (video.youtube_url) window.open(video.youtube_url, "_blank", "noopener");
        }}
        className="card-sacred group flex w-full flex-col overflow-hidden text-left"
        aria-label={`${t("watch")}: ${title}`}
      >
        <span className="relative block aspect-video w-full overflow-hidden bg-muted">
          {thumbnail ? (
            <img src={thumbnail} alt="" loading="lazy" className="size-full object-cover" />
          ) : null}
          <span className="absolute inset-0 flex items-center justify-center bg-foreground/15">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              <Play className="ml-0.5 size-6 fill-current" />
            </span>
          </span>
        </span>
        <span className="block p-4">
          {video.category ? (
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-primary">{video.category}</span>
          ) : null}
          <span className="block font-display text-xl font-semibold leading-snug">{title}</span>
          {description ? <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{description}</span> : null}
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl gap-3 p-4">
          <DialogHeader>
            <DialogTitle className="pr-6 font-display text-2xl">{title}</DialogTitle>
            <DialogDescription>{description || video.category || t("videos")}</DialogDescription>
          </DialogHeader>
          {open && uploaded ? (
            <video
              src={video.video_url}
              poster={thumbnail || undefined}
              controls
              autoPlay
              playsInline
              className="aspect-video w-full rounded-lg bg-black"
            />
          ) : open && id ? (
            <iframe
              title={title}
              src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
              allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="aspect-video w-full rounded-lg"
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
