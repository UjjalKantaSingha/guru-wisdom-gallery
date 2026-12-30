import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { AppShell } from "@/components/AppShell";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { SectionHeader } from "@/components/SectionHeader";
import { categoriesQuery, isUuid, photoQuotesQuery, settingsQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { formatQuoteDate, PHOTO_QUOTE_LANGS } from "@/lib/photo-quotes";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/photo-quotes")({
  validateSearch: (s: Record<string, unknown>): { cat?: string } => {
    const cat = s["cat"];
    return typeof cat === "string" && isUuid(cat) ? { cat } : {};
  },
  loader: async ({ context: { queryClient } }) => {
    const [settings] = await Promise.all([
      queryClient.ensureQueryData(settingsQuery),
      queryClient.ensureQueryData(categoriesQuery),
      // Every language, so switching shows the right pictures straight away.
      ...PHOTO_QUOTE_LANGS.map((l) => queryClient.ensureQueryData(photoQuotesQuery(l))),
    ]);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "Photo Quotes", "Quote pictures to view full-screen, download and share on WhatsApp."),
  component: PhotoQuotesPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">Photo quotes could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function PhotoQuotesPage() {
  const { cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t, pick, lang } = usePrefs();
  const categories = useSuspenseQuery(categoriesQuery).data;
  const all = useSuspenseQuery(photoQuotesQuery(lang)).data;
  const [lightbox, setLightbox] = useState<number | null>(null);

  const used = categories.filter((c) => all.some((p) => p.category_id === c.id));
  const active = cat && used.some((c) => c.id === cat) ? cat : "";
  const shown = active ? all.filter((p) => p.category_id === active) : all;
  const items = shown.map((p) => {
    const c = categories.find((x) => x.id === p.category_id);
    const description = [formatQuoteDate(p.quote_date, lang), c ? pick(c.name_en, c.name_hi) : ""].filter(Boolean).join(" · ");
    return { url: p.url, caption_en: p.title, caption_hi: p.title, description_en: description, description_hi: description, engagementId: p.id, engagementType: "photo_quote" as const };
  });

  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`;

  function pickCategory(id: string) {
    setLightbox(null);
    void navigate({ to: ".", search: id ? { cat: id } : {}, replace: true });
  }

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <SectionHeader title={t("photoQuotes")} />
        {used.length > 0 ? (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:flex-wrap sm:justify-center">
            <button type="button" className={chip(active === "")} aria-pressed={active === ""} onClick={() => pickCategory("")}>
              {t("allCategories")}
            </button>
            {used.map((c) => (
              <button key={c.id} type="button" className={chip(active === c.id)} aria-pressed={active === c.id} onClick={() => pickCategory(c.id)}>
                {pick(c.name_en, c.name_hi)}
              </button>
            ))}
          </div>
        ) : null}

        {shown.length > 0 ? (
          <ul className="mt-6 columns-2 gap-3 sm:columns-3 lg:columns-4">
            {shown.map((p, i) => (
              <li key={p.id} className="mb-3 break-inside-avoid">
                <button
                  type="button"
                  onClick={() => setLightbox(i)}
                  aria-label={p.title || t("photoQuotes")}
                  className="card-sacred block w-full overflow-hidden text-left"
                >
                  <img src={p.url} alt={p.title} loading={i < 4 ? "eager" : "lazy"} className="block h-auto w-full bg-muted" />
                  <span className="block p-2.5">
                    {p.title ? <span className="line-clamp-2 block text-sm font-medium text-foreground">{p.title}</span> : null}
                    <span className="block text-xs text-muted-foreground">{formatQuoteDate(p.quote_date, lang)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card-sacred mt-6 p-10 text-center text-muted-foreground">{t("noPhotoQuotes")}</p>
        )}
        <PhotoLightbox photos={items} index={lightbox} onIndexChange={setLightbox} whatsapp alwaysDownload />
      </div>
    </AppShell>
  );
}
