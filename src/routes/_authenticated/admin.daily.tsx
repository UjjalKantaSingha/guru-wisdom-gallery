import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Pencil, Search } from "lucide-react";
import { useState } from "react";

import { ConfirmDelete, PageTitle, StatusBadge, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { dailyKind, istDate } from "@/lib/daily";
import { adminPhotoQuotesQuery, dailyPhotoQuoteQuery, dailyQuoteQuery, ok, quotePickerQuery } from "@/lib/data";
import { PHOTO_QUOTE_LANG_NAMES, photoQuoteIn } from "@/lib/photo-quotes";
import { usePrefs } from "@/lib/prefs";
import { formatIst, publishStatus, type PublishStatus } from "@/lib/schedule";

export const Route = createFileRoute("/_authenticated/admin/daily")({
  component: AdminDaily,
});

function formatDate(d: string): string {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
}

function languageName(l: string): string {
  return l === "hi" || l === "bn" ? PHOTO_QUOTE_LANG_NAMES[l] : PHOTO_QUOTE_LANG_NAMES.en;
}

type Entry =
  | { kind: "text"; date: string; status: PublishStatus; text: string }
  | { kind: "photo"; date: string; status: PublishStatus; text: string; id: string; language: string; url: string; publishAt: string | null };

function AdminDaily() {
  const today = istDate();
  const { lang } = usePrefs();
  const [date, setDate] = useState(today);
  const [term, setTerm] = useState("");
  const [quoteId, setQuoteId] = useState("");
  const { run, busy } = useAdminAction([["admin"], ["quotes", "daily"]]);
  const todays = useQuery(dailyQuoteQuery(today)).data;
  const picker = useQuery(quotePickerQuery(term));
  const photos = useQuery(adminPhotoQuotesQuery).data ?? [];
  const todaysPhoto = photoQuoteIn(useQuery(dailyPhotoQuoteQuery(today)).data ?? [], lang);
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  const schedule = useQuery({
    queryKey: ["admin", "daily"],
    queryFn: async () =>
      ok(
        await supabase
          .from("daily_quotes")
          .select("quote_date, quote_id, quotes(text_en, text_hi)")
          .gte("quote_date", today)
          .order("quote_date")
          .limit(400),
      ),
  });

  async function save() {
    const done = await run(async () => {
      if (!date) throw new Error("Choose a date");
      if (!quoteId) throw new Error("Choose a quote");
      // One Daily Quote per date: a date with a photo quote cannot also take a text quote.
      if (photos.some((p) => p.quote_date === date)) {
        throw new Error("A photo quote is already set for this date. Move or delete it first, or choose another date.");
      }
      ok(await supabase.from("daily_quotes").upsert({ quote_date: date, quote_id: quoteId }).select("quote_date"));
    }, "Scheduled");
    if (done) setQuoteId("");
  }

  const showsPhoto = dailyKind(todays?.scheduled === true, todaysPhoto !== null) === "photo";
  // Text quotes and photo quotes in one calendar, by date. Past published photo quotes are left out.
  const entries: Entry[] = [
    ...(schedule.data ?? []).map((row): Entry => ({
      kind: "text",
      date: row.quote_date,
      status: row.quote_date <= today ? "published" : "scheduled",
      text: row.quotes?.text_en || row.quotes?.text_hi || "",
    })),
    ...photos
      .map((p): Entry => ({ kind: "photo", date: p.quote_date, status: publishStatus(p.publish_at), text: p.title || "Untitled", id: p.id, language: p.language, url: p.url, publishAt: p.publish_at }))
      .filter((e) => e.date >= today || e.status !== "published"),
  ]
    .filter((e) => (type === "all" || e.kind === type) && (status === "all" || e.status === status))
    .sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));

  return (
    <div>
      <PageTitle
        title="Schedule"
        description="One calendar for text quotes and photo quotes. Each date shows only one Daily Quote. Days with nothing scheduled rotate automatically through your published text quotes. All dates and times are India time (IST)."
      />

      <div className="card-sacred mb-8 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Showing today · {formatDate(today)}</p>
        <p className="mt-2 font-display text-xl leading-snug">
          {showsPhoto ? todaysPhoto?.title || "Photo quote" : todays?.quote ? todays.quote.text_en || todays.quote.text_hi : "No published quotes yet."}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{showsPhoto ? "Photo quote for today" : todays?.scheduled ? "Scheduled by you" : "Automatic rotation"}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="card-sacred flex flex-col gap-4 p-5">
          <h2 className="font-display text-2xl font-semibold">Schedule a text quote</h2>
          <p className="-mt-2 text-sm text-muted-foreground">
            To schedule photo quotes, open{" "}
            <Link to="/admin/photo-quotes" className="font-medium text-primary underline">Photo Quotes</Link>.
          </p>
          <div>
            <Label htmlFor="daily-date" className="mb-1.5 block">Date</Label>
            <Input id="daily-date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="daily-search" className="mb-1.5 block">Quote</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="daily-search" type="search" placeholder="Search quotes…" value={term} onChange={(e) => setTerm(e.target.value)} className="pl-9" />
            </div>
            <ul className="mt-2 flex max-h-72 flex-col gap-2 overflow-y-auto">
              {(picker.data ?? []).map((q) => (
                <li key={q.id}>
                  <button
                    type="button"
                    aria-pressed={quoteId === q.id}
                    onClick={() => setQuoteId(q.id)}
                    className={`w-full rounded-lg border-2 p-3 text-left text-sm leading-snug ${quoteId === q.id ? "border-primary bg-accent" : "border-border bg-card"}`}
                  >
                    {q.text_en || q.text_hi}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <Button disabled={busy} className="rounded-full" onClick={() => void save()}>
            <CalendarDays /> Schedule for this date
          </Button>
        </section>

        <section>
          <h2 className="mb-3 font-display text-2xl font-semibold">Calendar</h2>
          <div className="mb-3 grid grid-cols-2 gap-2">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger aria-label="Content type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="text">Text quotes</SelectItem>
                <SelectItem value="photo">Photo quotes</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger aria-label="Status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="published">Published</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <ul className="card-sacred divide-y divide-border">
            {entries.map((e) => (
              <li key={e.kind === "photo" ? e.id : `text-${e.date}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                  {e.kind === "photo" ? (
                    <img src={e.url} alt="" loading="lazy" className="size-14 shrink-0 rounded-md bg-muted object-contain" />
                  ) : (
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-md bg-accent font-display text-2xl text-primary" aria-hidden="true">“</span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">{formatDate(e.date)}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium">{e.kind === "photo" ? `Photo quote · ${languageName(e.language)}` : "Text quote"}</span>
                      <StatusBadge status={e.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm">{e.text}</p>
                    {e.kind === "photo" && e.status === "scheduled" && e.publishAt ? (
                      <p className="text-xs text-muted-foreground">Publishes {formatIst(e.publishAt)}</p>
                    ) : null}
                  </div>
                </div>
                {e.kind === "photo" ? (
                  <Button asChild variant="ghost" size="icon" aria-label="Manage in Photo Quotes">
                    <Link to="/admin/photo-quotes">
                      <Pencil />
                    </Link>
                  </Button>
                ) : (
                  <ConfirmDelete
                    title="Remove this scheduled quote?"
                    description="That day will go back to the automatic rotation. The quote itself is kept."
                    onConfirm={() => void run(async () => { ok(await supabase.from("daily_quotes").delete().eq("quote_date", e.date).select("quote_date")); }, "Removed from schedule")}
                  />
                )}
              </li>
            ))}
            {schedule.data && entries.length === 0 ? <li className="p-8 text-center text-muted-foreground">Nothing here yet.</li> : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
