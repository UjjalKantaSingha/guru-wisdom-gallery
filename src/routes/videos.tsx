import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { SectionHeader } from "@/components/SectionHeader";
import { VideoCard } from "@/components/VideoCard";
import { settingsQuery, videosQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/videos")({
  validateSearch: (s: Record<string, unknown>): { cat?: string } => {
    const cat = s["cat"];
    return typeof cat === "string" && cat ? { cat } : {};
  },
  loader: async ({ context: { queryClient } }) => {
    const [settings] = await Promise.all([
      queryClient.ensureQueryData(settingsQuery),
      queryClient.ensureQueryData(videosQuery),
    ]);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "Videos & Discourses", "Video lectures and spiritual discourses to watch."),
  component: VideosPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">Videos could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function VideosPage() {
  const { cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t } = usePrefs();
  const videos = useSuspenseQuery(videosQuery).data;
  const categories = [...new Set(videos.map((v) => v.category).filter(Boolean))].sort();
  const active = cat ?? "";
  const shown = active ? videos.filter((v) => v.category === active) : videos;

  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`;

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <SectionHeader title={t("videos")} />
        {categories.length > 0 ? (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:flex-wrap sm:justify-center">
            <button type="button" className={chip(active === "")} aria-pressed={active === ""} onClick={() => void navigate({ to: ".", search: {}, replace: true })}>
              {t("allCategories")}
            </button>
            {categories.map((c) => (
              <button key={c} type="button" className={chip(active === c)} aria-pressed={active === c} onClick={() => void navigate({ to: ".", search: { cat: c }, replace: true })}>
                {c}
              </button>
            ))}
          </div>
        ) : null}
        {shown.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        ) : (
          <p className="card-sacred mt-6 p-10 text-center text-muted-foreground">{t("noVideos")}</p>
        )}
      </div>
    </AppShell>
  );
}
