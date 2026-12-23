import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { ConfirmDelete, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { categoriesQuery, ok } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/admin/categories")({
  component: AdminCategories,
});

interface Draft {
  id: string | null;
  name_en: string;
  name_hi: string;
  sort_order: string;
}

function AdminCategories() {
  const categories = useQuery(categoriesQuery).data ?? [];
  const [draft, setDraft] = useState<Draft | null>(null);
  const { run, busy } = useAdminAction([["categories"], ["admin"]]);

  async function save() {
    if (!draft) return;
    const values = { name_en: draft.name_en.trim(), name_hi: draft.name_hi.trim(), sort_order: Number(draft.sort_order) || 0 };
    const done = await run(async () => {
      if (!values.name_en) throw new Error("Add the category name in English");
      if (draft.id) ok(await supabase.from("categories").update(values).eq("id", draft.id).select("id"));
      else ok(await supabase.from("categories").insert(values).select("id"));
    });
    if (done) setDraft(null);
  }

  return (
    <div>
      <PageTitle
        title="Categories"
        description="Group quotes so devotees can browse by topic."
        action={
          <Button className="rounded-full" onClick={() => setDraft({ id: null, name_en: "", name_hi: "", sort_order: String(categories.length + 1) })}>
            <Plus /> Add category
          </Button>
        }
      />
      <ul className="card-sacred divide-y divide-border">
        {categories.map((c) => (
          <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
            <div className="min-w-0">
              <p className="truncate font-medium">{c.name_en}</p>
              <p className="truncate text-sm text-muted-foreground">{c.name_hi || "No Hindi name yet"}</p>
            </div>
            <div className="flex shrink-0">
              <Button variant="ghost" size="icon" aria-label={`Edit ${c.name_en}`} onClick={() => setDraft({ id: c.id, name_en: c.name_en, name_hi: c.name_hi, sort_order: String(c.sort_order) })}>
                <Pencil />
              </Button>
              <ConfirmDelete
                title={`Delete "${c.name_en}"?`}
                description="Quotes in this category are kept and become uncategorised."
                onConfirm={() => void run(async () => { ok(await supabase.from("categories").delete().eq("id", c.id).select("id")); }, "Category deleted")}
              />
            </div>
          </li>
        ))}
        {categories.length === 0 ? <li className="p-8 text-center text-muted-foreground">No categories yet.</li> : null}
      </ul>

      <Dialog open={draft !== null} onOpenChange={(o) => (o ? undefined : setDraft(null))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{draft?.id ? "Edit category" : "Add category"}</DialogTitle>
            <DialogDescription>Shown as a filter on the Quotes page.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="flex flex-col gap-4">
              <TextField label="Name (English)" value={draft.name_en} onChange={(v) => setDraft({ ...draft, name_en: v })} />
              <TextField label="Name (Hindi)" value={draft.name_hi} onChange={(v) => setDraft({ ...draft, name_hi: v })} />
              <TextField label="Position" type="number" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} hint="Lower numbers appear first." />
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
            <Button disabled={busy} onClick={() => void save()}>Save category</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
