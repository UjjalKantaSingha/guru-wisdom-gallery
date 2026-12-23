import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Search } from "lucide-react";
import { useState } from "react";

import { ConfirmDelete, PageTitle, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { istDate } from "@/lib/daily";
import { dailyQuoteQuery, ok, quotePickerQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/admin/daily")({
  component: AdminDaily,
});

function formatDate(d: string): string {
  return new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
}

function AdminDaily() {
  const today = istDate();
  const [date, setDate] = useState(today);
  const [term, setTerm] = useState("");
  const [quoteId, setQuoteId] = useState("");
  const { run, busy } = useAdminAction([["admin"], ["quotes", "daily"]]);
  const todays = useQuery(dailyQuoteQuery(today)).data;
  const picker = useQuery(quotePickerQuery(term));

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
      ok(await supabase.from("daily_quotes").upsert({ quote_date: date, quote_id: quoteId }).select("quote_date"));
    }, "Scheduled");
    if (done) setQuoteId("");
  }

  return (
    <div>
      <PageTitle
        title="Daily quote"
        description="Choose which quote appears on a given date. Days without a scheduled quote rotate automatically through your published quotes. The day changes at midnight Indian time."
      />

      <div className="card-sacred mb-8 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Showing today · {formatDate(today)}</p>
        <p className="mt-2 font-display text-xl leading-snug">
          {todays?.quote ? todays.quote.text_en || todays.quote.text_hi : "No published quotes yet."}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{todays?.scheduled ? "Scheduled by you" : "Automatic rotation"}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="card-sacred flex flex-col gap-4 p-5">
          <h2 className="font-display text-2xl font-semibold">Schedule a quote</h2>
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
          <h2 className="mb-3 font-display text-2xl font-semibold">Upcoming schedule</h2>
          <ul className="card-sacred divide-y divide-border">
            {(schedule.data ?? []).map((row) => (
              <li key={row.quote_date} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">{formatDate(row.quote_date)}</p>
                  <p className="mt-1 line-clamp-2 text-sm">{row.quotes?.text_en || row.quotes?.text_hi}</p>
                </div>
                <ConfirmDelete
                  title="Remove this scheduled quote?"
                  description="That day will go back to the automatic rotation. The quote itself is kept."
                  onConfirm={() => void run(async () => { ok(await supabase.from("daily_quotes").delete().eq("quote_date", row.quote_date).select("quote_date")); }, "Removed from schedule")}
                />
              </li>
            ))}
            {schedule.data?.length === 0 ? <li className="p-8 text-center text-muted-foreground">Nothing scheduled yet.</li> : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
