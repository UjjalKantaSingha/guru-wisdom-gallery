import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Search, Star } from "lucide-react";
import { useState } from "react";

import { ConfirmDelete, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, cleanTerm, ok, type Quote } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/admin/legacy-quotes")({
  component: AdminQuotes,
});

interface Draft {
  id: string | null;
  text_en: string;
  text_hi: string;
  source: string;
  category_id: string;
  is_featured: boolean;
  is_published: boolean;
}

const EMPTY: Draft = { id: null, text_en: "", text_hi: "", source: "", category_id: "none", is_featured: false, is_published: true };
const PAGE = 50;

function AdminQuotes() {
  const [term, setTerm] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [draft, setDraft] = useState<Draft | null>(null);
  const { run, busy } = useAdminAction([["admin"], ["quotes"]]);
  const categories = useQuery(categoriesQuery).data ?? [];

  const list = useQuery({
    queryKey: ["admin", "quotes", term, limit],
    queryFn: async () => {
      let qb = supabase.from("quotes").select("*").order("created_at", { ascending: false }).order("id").limit(limit + 1);
      const t = cleanTerm(term);
      if (t) qb = qb.or(`text_en.ilike.%${t}%,text_hi.ilike.%${t}%`);
      return ok(await qb);
    },
  });
  const rows = (list.data ?? []).slice(0, limit);
  const hasMore = (list.data ?? []).length > limit;

  function edit(q: Quote) {
    setDraft({
      id: q.id,
      text_en: q.text_en,
      text_hi: q.text_hi,
      source: q.source,
      category_id: q.category_id ?? "none",
      is_featured: q.is_featured,
      is_published: q.is_published,
    });
  }

  async function save() {
    if (!draft) return;
    const values = {
      text_en: draft.text_en.trim(),
      text_hi: draft.text_hi.trim(),
      source: draft.source.trim(),
      category_id: draft.category_id === "none" ? null : draft.category_id,
      is_featured: draft.is_featured,
      is_published: draft.is_published,
    };
    const done = await run(async () => {
      if (!values.text_en && !values.text_hi) throw new Error("Add the quote in English or Hindi");
      if (draft.id) ok(await supabase.from("quotes").update(values).eq("id", draft.id).select("id"));
      else ok(await supabase.from("quotes").insert(values).select("id"));
    });
    if (done) setDraft(null);
  }

  return (
    <div>
      <PageTitle
        title="Post"
        description="Add only authentic, verified teachings. Each quote can have an English and a Hindi version."
        action={
          <Button className="rounded-full" onClick={() => setDraft(EMPTY)}>
            <Plus /> Add quote
          </Button>
        }
      />
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" aria-label="Search quotes" placeholder="Search quotes…" value={term} onChange={(e) => { setTerm(e.target.value); setLimit(PAGE); }} className="pl-9" />
      </div>

      <ul className="flex flex-col gap-3">
        {rows.map((q) => {
          const cat = categories.find((c) => c.id === q.category_id);
          return (
            <li key={q.id} className="card-sacred grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-4">
              <div className="min-w-0">
                {q.text_en ? <p className="font-display text-lg leading-snug">{q.text_en}</p> : null}
                {q.text_hi ? <p className="mt-1 font-display text-lg leading-snug text-muted-foreground">{q.text_hi}</p> : null}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {cat ? <Badge variant="secondary">{cat.name_en}</Badge> : null}
                  {q.is_featured ? <Badge><Star className="mr-1 size-3" /> Featured</Badge> : null}
                  {!q.is_published ? <Badge variant="outline">Hidden</Badge> : null}
                  {q.source ? <span className="text-xs text-muted-foreground">Source: {q.source}</span> : null}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                <Button variant="ghost" size="icon" aria-label="Edit quote" onClick={() => edit(q)}>
                  <Pencil />
                </Button>
                <ConfirmDelete
                  title="Delete this quote?"
                  description="It will be removed from the app, from favorites and from the daily schedule."
                  onConfirm={() => void run(async () => { ok(await supabase.from("quotes").delete().eq("id", q.id).select("id")); }, "Quote deleted")}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {!list.isLoading && rows.length === 0 ? <p className="card-sacred p-8 text-center text-muted-foreground">No quotes found.</p> : null}
      {hasMore ? (
        <div className="mt-6 flex justify-center">
          <Button variant="outline" className="rounded-full" onClick={() => setLimit((l) => l + PAGE)}>Load more</Button>
        </div>
      ) : null}

      <Dialog open={draft !== null} onOpenChange={(o) => (o ? undefined : setDraft(null))}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{draft?.id ? "Edit quote" : "Add quote"}</DialogTitle>
            <DialogDescription>Enter the teaching exactly as your Guru gave it.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="flex flex-col gap-4">
              <TextField label="Quote (English)" multiline value={draft.text_en} onChange={(v) => setDraft({ ...draft, text_en: v })} />
              <TextField label="Quote (Hindi)" multiline value={draft.text_hi} onChange={(v) => setDraft({ ...draft, text_hi: v })} />
              <TextField label="Source (optional)" value={draft.source} onChange={(v) => setDraft({ ...draft, source: v })} hint="For your records, for example the lecture or book it came from." />
              <div>
                <Label htmlFor="quote-category" className="mb-1.5 block">Category</Label>
                <Select value={draft.category_id} onValueChange={(v) => setDraft({ ...draft, category_id: v })}>
                  <SelectTrigger id="quote-category"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No category</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name_en}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="quote-featured">Show in Featured Teachings</Label>
                <Switch id="quote-featured" checked={draft.is_featured} onCheckedChange={(v) => setDraft({ ...draft, is_featured: v })} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="quote-published">Visible in the app</Label>
                <Switch id="quote-published" checked={draft.is_published} onCheckedChange={(v) => setDraft({ ...draft, is_published: v })} />
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
            <Button disabled={busy} onClick={() => void save()}>Save quote</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
