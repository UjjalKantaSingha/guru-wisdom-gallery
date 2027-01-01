import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppShell } from "@/components/AppShell";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { SectionHeader } from "@/components/SectionHeader";
import { VideoCard } from "@/components/VideoCard";
import { albumsQuery, photosQuery, settingsQuery, videosQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/gallery")({
  validateSearch: (s: Record<string, unknown>): { album?: string } => {
    const album = s["album"];
    return typeof album === "string" && album ? { album } : {};
  },
  loader: async ({ context: { queryClient } }) => {
    const [settings] = await Promise.all([
      queryClient.ensureQueryData(settingsQuery),
      queryClient.ensureQueryData(albumsQuery),
      queryClient.ensureQueryData(photosQuery),
      queryClient.ensureQueryData(videosQuery),
    ]);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "Gallery", "Photographs and videos to view, download and share."),
  component: GalleryPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">The gallery could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function GalleryPage() {
  const { album } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t, pick } = usePrefs();
  const albums = useSuspenseQuery(albumsQuery).data;
  const photos = useSuspenseQuery(photosQuery).data;
  const videos = useSuspenseQuery(videosQuery).data;
  const [lightbox, setLightbox] = useState<number | null>(null);

  const active = album ?? "";
  const shownPhotos = active ? photos.filter((p) => p.album_id === active) : photos;
  const shownVideos = active ? videos.filter((v) => v.album_id === active) : videos;

  const mediaItems = [
    ...shownPhotos.map((item) => ({ type: "photo" as const, item })),
    ...shownVideos.map((item) => ({ type: "video" as const, item })),
  ];

  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`;

  function pickAlbum(id: string) {
    setLightbox(null);
    void navigate({ to: ".", search: id ? { album: id } : {}, replace: true });
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <SectionHeader title={t("gallery")} />

        {albums.length > 0 ? (
          <div className="mt-5">
            <div className="mb-4 flex justify-center">
              <button type="button" className={chip(active === "")} aria-pressed={active === ""} onClick={() => pickAlbum("")}>
                {t("allAlbums")}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {albums.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-pressed={active === a.id}
                  onClick={() => pickAlbum(a.id)}
                  className={`group overflow-hidden rounded-[calc(var(--radius)+4px)] border bg-card text-left shadow-card transition-all hover:-translate-y-0.5 hover:shadow-lg ${active === a.id ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
                >
                  <div className="aspect-[16/9] overflow-hidden bg-muted">
                    {a.cover_url ? (
                      <img
                        src={a.cover_url}
                        alt={pick(a.name_en, a.name_hi)}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center p-3 text-center text-sm text-muted-foreground">
                        {pick(a.name_en, a.name_hi)}
                      </div>
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="line-clamp-1 text-sm font-semibold text-foreground">
                      {pick(a.name_en, a.name_hi)}
                    </h3>
                    {pick(a.description_en, a.description_hi) ? (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {pick(a.description_en, a.description_hi)}
                      </p>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {mediaItems.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {mediaItems.map((media, i) => {
              if (media.type === "video") {
                return <VideoCard key={`video-${media.item.id}`} video={media.item} />;
              }

              const p = media.item;
              const photoIndex = shownPhotos.findIndex((photo) => photo.id === p.id);
              const caption = pick(p.caption_en, p.caption_hi);

              return (
                <button
                  key={`photo-${p.id}`}
                  type="button"
                  onClick={() => setLightbox(photoIndex)}
                  aria-label={caption || t("gallery")}
                  className="group relative aspect-[4/5] overflow-hidden rounded-[calc(var(--radius)+4px)] shadow-card"
                >
                  <img
                    src={p.url}
                    alt={caption}
                    loading={i < 4 ? "eager" : "lazy"}
                    className="size-full object-cover"
                  />
                  {caption ? (
                    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-foreground/80 to-transparent p-3 pt-8 text-left text-xs font-medium text-background">
                      <span className="line-clamp-2">{caption}</span>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="card-sacred mt-6 p-10 text-center text-muted-foreground">
            {t("noPhotos")}
          </p>
        )}

        <PhotoLightbox photos={shownPhotos} index={lightbox} onIndexChange={setLightbox} />
      </div>
    </AppShell>
  );
}
