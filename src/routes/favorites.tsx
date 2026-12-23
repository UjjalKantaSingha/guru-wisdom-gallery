import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { QuoteCard } from "@/components/QuoteCard";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useFavorites } from "@/hooks/use-favorites";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, settingsQuery } from "@/lib/data";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";

export const Route = createFileRoute("/favorites")({
  loader: async ({ context: { queryClient } }) => {
    const [settings] = await Promise.all([
      queryClient.ensureQueryData(settingsQuery),
      queryClient.ensureQueryData(categoriesQuery),
    ]);
    return { appName: settings.identity.appName };
  },
  head: ({ loaderData }) => pageHead(loaderData?.appName, "Favorites", "Your saved spiritual quotes in one place."),
  component: FavoritesPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">Favorites could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function FavoritesPage() {
  const { t } = usePrefs();
  const { user, ready } = useAuth();
  const { ids } = useFavorites();
  const categories = useSuspenseQuery(categoriesQuery).data;
  const quotes = useQuery({
    queryKey: ["favorites", user?.id, "quotes", ids],
    enabled: Boolean(user) && ids.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.from("quotes").select("*").in("id", ids);
      if (error) throw new Error(error.message);
      return ids.flatMap((id) => data.filter((q) => q.id === id));
    },
  });
  const list = ids.length > 0 ? (quotes.data ?? []) : [];

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <SectionHeader title={t("favorites")} />
        {!ready ? null : !user ? (
          <div className="card-sacred mx-auto flex max-w-md flex-col items-center gap-4 p-10 text-center">
            <Heart className="size-10 text-primary" aria-hidden="true" />
            <p className="text-muted-foreground">{t("signInToSave")}</p>
            <Button asChild className="rounded-full">
              <Link to="/auth">{t("signIn")}</Link>
            </Button>
          </div>
        ) : list.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((q) => (
              <QuoteCard key={q.id} quote={q} categories={categories} />
            ))}
          </div>
        ) : quotes.isLoading ? null : (
          <div className="card-sacred mx-auto flex max-w-md flex-col items-center gap-4 p-10 text-center">
            <p className="text-muted-foreground">{t("noFavorites")}</p>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/quotes">{t("browseQuotes")}</Link>
            </Button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
