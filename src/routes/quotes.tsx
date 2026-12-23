import { useSuspenseInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/AppShell";
import { QuoteCard } from "@/components/QuoteCard";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { categoriesQuery, quotesInfinite, settingsQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/quotes")({
  validateSearch: (s: Record<string, unknown>): { q?: string; cat?: string } => {
    const out: { q?: string; cat?: string } = {};
    const q = s["q"];
    const cat = s["cat"];
    if (typeof q === "string" && q) out.q = q;
    if (typeof cat === "string" && cat) out.cat = cat;
    return out;
  },
  loaderDeps: ({ search }) => ({ q: search.q ?? "", cat: search.cat ?? "" }),
  loader: async ({ context: { queryClient }, deps }) => {
    const [settings] = await Promise.all([
      queryClient.ensureQueryData(settingsQuery),
      queryClient.ensureQueryData(categoriesQuery),
      queryClient.ensureInfiniteQueryData(quotesInfinite(deps)),
    ]);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "Quotes", "Search and browse spiritual quotes by category, in Hindi and English."),
  component: QuotesPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">Quotes could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function QuotesPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t, pick } = usePrefs();
  const q = search.q ?? "";
  const cat = search.cat ?? "";
  const categories = useSuspenseQuery(categoriesQuery).data;
  const list = useSuspenseInfiniteQuery(quotesInfinite({ q, cat }));
  const quotes = list.data.pages.flat();
  const [term, setTerm] = useState(q);

  function go(nextQ: string, nextCat: string) {
    const next: { q?: string; cat?: string } = {};
    if (nextQ) next.q = nextQ;
    if (nextCat) next.cat = nextCat;
    void navigate({ to: ".", search: next, replace: true });
  }

  useEffect(() => {
    if (term === q) return;
    const id = window.setTimeout(() => go(term.trim(), cat), 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const chip = (active: boolean) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`;

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <SectionHeader title={t("quotes")} />
        <div className="relative mx-auto max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={t("searchQuotes")}
            aria-label={t("searchQuotes")}
            className="h-12 rounded-full bg-card pl-11 text-base"
          />
        </div>
        <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2 sm:flex-wrap sm:justify-center">
          <button type="button" className={chip(cat === "")} aria-pressed={cat === ""} onClick={() => go(q, "")}>
            {t("allCategories")}
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" className={chip(cat === c.id)} aria-pressed={cat === c.id} onClick={() => go(q, c.id)}>
              {pick(c.name_en, c.name_hi)}
            </button>
          ))}
        </div>

        {quotes.length > 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {quotes.map((quote) => (
              <QuoteCard key={quote.id} quote={quote} categories={categories} />
            ))}
          </div>
        ) : (
          <p className="card-sacred mt-6 p-10 text-center text-muted-foreground">{t("noQuotes")}</p>
        )}
        {list.hasNextPage ? (
          <div className="mt-8 flex justify-center">
            <Button variant="outline" className="rounded-full" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
              {t("loadMore")}
            </Button>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
