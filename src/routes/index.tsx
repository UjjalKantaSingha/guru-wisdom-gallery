import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Brush, Heart } from "lucide-react";
import { useState, type ReactNode } from "react";

import bannerAsset from "@/assets/temple-banner.jpg.asset.json";
import { AppShell } from "@/components/AppShell";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { QuoteCard } from "@/components/QuoteCard";
import { ReminderButton } from "@/components/ReminderButton";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { VideoCard } from "@/components/VideoCard";
import { useSettings } from "@/hooks/use-settings";
import { istDate } from "@/lib/daily";
import {
  categoriesQuery,
  dailyQuoteQuery,
  featuredQuotesQuery,
  latestQuotesQuery,
  photosQuery,
  settingsQuery,
  videosQuery,
} from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";
import type { SectionKey } from "@/lib/settings";

export const Route = createFileRoute("/")({
  loader: async ({ context: { queryClient } }) => {
    const settings = await queryClient.ensureQueryData(settingsQuery);
    const date = istDate();
    await Promise.all([
      queryClient.ensureQueryData(categoriesQuery),
      queryClient.ensureQueryData(dailyQuoteQuery(date)),
      queryClient.ensureQueryData(featuredQuotesQuery),
      queryClient.ensureQueryData(latestQuotesQuery(settings.home.latestCount)),
      queryClient.ensureQueryData(photosQuery),
      queryClient.ensureQueryData(videosQuery),
    ]);
    return { appName: settings.identity.appName, subtitle: settings.identity.subtitle, date };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "", loaderData?.subtitle ?? "Daily spiritual quotes, photographs and discourses."),
  component: HomePage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">This page could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function ViewAll({ to, label }: { to: "/quotes" | "/gallery" | "/videos"; label: string }) {
  return (
    <Button asChild variant="link" className="h-auto p-0 text-primary">
      <Link to={to}>{label} →</Link>
    </Button>
  );
}

function HomePage() {
  const { date } = Route.useLoaderData();
  const settings = useSettings();
  const { identity, home } = settings;
  const { lang, setLang, t, pick } = usePrefs();
  const categories = useSuspenseQuery(categoriesQuery).data;
  const daily = useSuspenseQuery(dailyQuoteQuery(date)).data;
  const featured = useSuspenseQuery(featuredQuotesQuery).data;
  const latest = useSuspenseQuery(latestQuotesQuery(home.latestCount)).data;
  const photos = useSuspenseQuery(photosQuery).data;
  const videos = useSuspenseQuery(videosQuery).data;
  const [lightbox, setLightbox] = useState<number | null>(null);

  const title = (key: SectionKey) => pick(home.titles[key].en, home.titles[key].hi);
  const previewPhotos = photos.slice(0, 8);
  const guru = pick(identity.guruName, identity.guruNameHi);
  const dailyText = daily.quote ? pick(daily.quote.text_en, daily.quote.text_hi) : "";

  const sections: Record<SectionKey, ReactNode> = {
    daily: (
      <section aria-labelledby="sec-daily">
        <SectionHeader title={title("daily")} />
        <span id="sec-daily" className="sr-only">{title("daily")}</span>
        {daily.quote ? (
          <QuoteCard quote={daily.quote} categories={categories} variant="feature" />
        ) : (
          <p className="card-sacred p-8 text-center text-muted-foreground">{t("noDaily")}</p>
        )}
        <div className="mt-4 flex justify-center">
          <ReminderButton
            date={date}
            title={`${identity.appName} · ${title("daily")}`}
            body={dailyText}
            icon={identity.icon192Url || "/icon-192.png"}
          />
        </div>
      </section>
    ),
    featured:
      featured.length > 0 ? (
        <section>
          <SectionHeader title={title("featured")} />
          <div className="grid gap-4 sm:grid-cols-2">
            {featured.map((q) => (
              <QuoteCard key={q.id} quote={q} categories={categories} />
            ))}
          </div>
        </section>
      ) : null,
    latest: (
      <section>
        <SectionHeader title={title("latest")} action={<ViewAll to="/quotes" label={t("viewAll")} />} />
        {latest.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.map((q) => (
              <QuoteCard key={q.id} quote={q} categories={categories} />
            ))}
          </div>
        ) : (
          <p className="card-sacred p-8 text-center text-muted-foreground">{t("noQuotes")}</p>
        )}
      </section>
    ),
    gallery: (
      <section>
        <SectionHeader title={title("gallery")} action={<ViewAll to="/gallery" label={t("viewAll")} />} />
        {previewPhotos.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {previewPhotos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setLightbox(i)}
                className="group aspect-[4/5] overflow-hidden rounded-[calc(var(--radius)+4px)] shadow-card"
                aria-label={pick(p.caption_en, p.caption_hi) || t("gallery")}
              >
                <img
                  src={p.url}
                  alt={pick(p.caption_en, p.caption_hi)}
                  loading="lazy"
                  className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </button>
            ))}
          </div>
        ) : (
          <p className="card-sacred p-8 text-center text-muted-foreground">{t("noPhotos")}</p>
        )}
        <PhotoLightbox photos={previewPhotos} index={lightbox} onIndexChange={setLightbox} />
      </section>
    ),
    videos: (
      <section>
        <SectionHeader title={title("videos")} action={<ViewAll to="/videos" label={t("viewAll")} />} />
        {videos.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {videos.slice(0, 3).map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        ) : (
          <p className="card-sacred p-8 text-center text-muted-foreground">{t("noVideos")}</p>
        )}
      </section>
    ),
    poster: (
      <section className="bg-sacred flex flex-col items-center gap-4 rounded-[calc(var(--radius)+10px)] p-8 text-center shadow-card sm:p-12">
        <Brush className="size-9 opacity-80" aria-hidden="true" />
        <h2 className="font-display text-3xl font-semibold sm:text-4xl">{title("poster")}</h2>
        <p className="max-w-md text-primary-foreground/85">{t("posterHint")}</p>
        <Button asChild size="lg" variant="secondary" className="rounded-full">
          <Link to="/poster">{t("createPoster")}</Link>
        </Button>
      </section>
    ),
    favorites: (
      <section className="card-sacred grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-6">
        <div className="min-w-0">
          <h2 className="truncate font-display text-2xl font-semibold">{title("favorites")}</h2>
          <p className="text-sm text-muted-foreground">{t("favoritesHint")}</p>
        </div>
        <Button asChild className="shrink-0 rounded-full">
          <Link to="/favorites">
            <Heart /> {t("openFavorites")}
          </Link>
        </Button>
      </section>
    ),
  };

  return (
    <AppShell>
      <section className="relative isolate">
        {home.showBanner ? (
          <div className="relative h-52 overflow-hidden sm:h-72 lg:h-96">
            <img
              src={identity.bannerUrl || bannerAsset.url}
              alt=""
              fetchPriority="high"
              width={1600}
              height={900}
              className="size-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-background" />
          </div>
        ) : (
          <div className="h-10" />
        )}
        <div className={`mx-auto flex max-w-3xl flex-col items-center px-5 text-center ${home.showBanner ? "-mt-20 sm:-mt-24" : ""}`}>
          <img
            src={identity.guruPhotoUrl || "/icon-512.png"}
            alt={guru}
            width={176}
            height={176}
            className="ring-gold relative size-36 rounded-full object-cover sm:size-44"
          />
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-primary">
            {pick(identity.guruTitle, identity.guruTitleHi)}
          </p>
          <h1 className="animate-fade-up mt-2 font-display text-4xl font-semibold leading-tight text-foreground sm:text-6xl">
            {guru}
          </h1>
          <p className="animate-fade-up mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {pick(identity.introEn, identity.introHi)}
          </p>
          <div role="group" aria-label={t("language")} className="mt-6 inline-flex rounded-full border border-border bg-card p-1 shadow-sm">
            {(["en", "hi"] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-colors ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {l === "en" ? "English" : "हिन्दी"}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto mt-12 flex max-w-6xl flex-col gap-14 px-4">
        {home.sections
          .filter((s) => s.visible)
          .map((s) => {
            const node = sections[s.key];
            return node ? <div key={s.key}>{node}</div> : null;
          })}
      </div>
    </AppShell>
  );
}
