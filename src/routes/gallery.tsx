import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppShell } from "@/components/AppShell";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { SectionHeader } from "@/components/SectionHeader";
import { albumsQuery, photosQuery, settingsQuery } from "@/lib/data";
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
    ]);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "Photo Gallery", "Photographs and darshan albums to view, download and share."),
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
  const [lightbox, setLightbox] = useState<number | null>(null);
  const active = album ?? "";
  const shown = active ? photos.filter((p) => p.album_id === active) : photos;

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
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:flex-wrap sm:justify-center">
            <button type="button" className={chip(active === "")} aria-pressed={active === ""} onClick={() => pickAlbum("")}>
              {t("allAlbums")}
            </button>
            {albums.map((a) => (
              <button key={a.id} type="button" className={chip(active === a.id)} aria-pressed={active === a.id} onClick={() => pickAlbum(a.id)}>
                {pick(a.name_en, a.name_hi)}
              </button>
            ))}
          </div>
        ) : null}

        {shown.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((p, i) => {
              const caption = pick(p.caption_en, p.caption_hi);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setLightbox(i)}
                  aria-label={caption || t("gallery")}
                  className="group relative aspect-[4/5] overflow-hidden rounded-[calc(var(--radius)+4px)] shadow-card"
                >
                  <img
                    src={p.url}
                    alt={caption}
                    loading={i < 4 ? "eager" : "lazy"}
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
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
          <p className="card-sacred mt-6 p-10 text-center text-muted-foreground">{t("noPhotos")}</p>
        )}
        <PhotoLightbox photos={shown} index={lightbox} onIndexChange={setLightbox} />
      </div>
    </AppShell>
  );
}
