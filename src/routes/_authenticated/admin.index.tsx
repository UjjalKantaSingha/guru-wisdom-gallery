import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Circle } from "lucide-react";

import { PageTitle } from "@/components/admin/fields";
import { useSettings } from "@/hooks/use-settings";
import { supabase } from "@/integrations/supabase/client";
import { istDate } from "@/lib/daily";
import { DEFAULT_SETTINGS } from "@/lib/settings";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminOverview,
});

async function count(table: "quotes" | "photo_quotes" | "photos" | "videos" | "categories" | "poster_templates"): Promise<number> {
  const { count: n, error } = await supabase.from(table).select("id", { count: "exact", head: true });
  if (error) throw new Error(error.message);
  return n ?? 0;
}

function AdminOverview() {
  const { identity } = useSettings();
  const stats = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const today = istDate();
      const [quotes, photoQuotes, photos, videos, categories, posters, scheduled, samples] = await Promise.all([
        count("quotes"),
        count("photo_quotes"),
        count("photos"),
        count("videos"),
        count("categories"),
        count("poster_templates"),
        supabase.from("daily_quotes").select("quote_date", { count: "exact", head: true }).gte("quote_date", today),
        supabase.from("quotes").select("id", { count: "exact", head: true }).eq("source", "Sample"),
      ]);
      return { quotes, photoQuotes, photos, videos, categories, posters, scheduled: scheduled.count ?? 0, samples: samples.count ?? 0 };
    },
  });
  const s = stats.data;
  const d = DEFAULT_SETTINGS.identity;

  const cards = [
    { label: "Quotes", value: s?.quotes, to: "/admin/quotes" },
    { label: "Photo quotes", value: s?.photoQuotes, to: "/admin/photo-quotes" },
    { label: "Photographs", value: s?.photos, to: "/admin/gallery" },
    { label: "Categories", value: s?.categories, to: "/admin/categories" },
    { label: "Scheduled daily quotes", value: s?.scheduled, to: "/admin/daily" },
  ] as const;

  const steps = [
    { done: identity.guruName !== d.guruName, label: "Add your Guru's name and introduction", to: "/admin/details" },
    { done: identity.guruPhotoUrl !== "", label: "Upload your Guru's profile photograph", to: "/admin/details" },
    { done: (s?.photos ?? 0) > 4, label: "Upload your photographs", to: "/admin/gallery" },
    { done: (s?.quotes ?? 0) - (s?.samples ?? 0) >= 30, label: "Add at least one month of authentic quotes (30)", to: "/admin/quotes" },
    { done: (s?.samples ?? 0) === 0 && s !== undefined, label: "Remove the sample quotes", to: "/admin/quotes" },
    { done: (s?.scheduled ?? 0) > 0, label: "Schedule daily quotes for upcoming dates", to: "/admin/daily" },
  ] as const;

  return (
    <div>
      <PageTitle
        title="Overview"
        description="The app is in development and has not been published. Everything below is private to you until you choose to publish."
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="card-sacred p-5">
            <p className="font-display text-4xl font-semibold text-primary">{c.value ?? "–"}</p>
            <p className="mt-1 text-sm text-muted-foreground">{c.label}</p>
          </Link>
        ))}
      </div>

      <h2 className="mb-3 mt-10 font-display text-2xl font-semibold">Getting ready</h2>
      <ul className="card-sacred divide-y divide-border">
        {steps.map((step) => (
          <li key={step.label}>
            <Link to={step.to} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 p-4 hover:bg-accent/50">
              {step.done ? <CheckCircle2 className="size-5 text-primary" /> : <Circle className="size-5 text-muted-foreground" />}
              <span className={step.done ? "text-muted-foreground line-through" : ""}>{step.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
