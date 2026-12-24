import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, Loader2, Pencil } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDelete, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { istDate } from "@/lib/daily";
import { categoriesQuery, ok, photoQuotesQuery, type PhotoQuote } from "@/lib/data";
import { formatQuoteDate, PHOTO_QUOTE_ACCEPT, photoQuoteFileProblem } from "@/lib/photo-quotes";
import { removeImage, uploadImage } from "@/lib/upload";

export const Route = createFileRoute("/_authenticated/admin/photo-quotes")({
  component: AdminPhotoQuotes,
});

const NONE = "none";

interface Draft {
  /** Missing while adding a new photo quote. */
  id?: string;
  title: string;
  quote_date: string;
  category_id: string;
  /** Picture already saved (when editing). */
  currentUrl: string;
  /** Newly chosen picture, not uploaded until Save. */
  file: File | null;
}

function AdminPhotoQuotes() {
  const items = useQuery(photoQuotesQuery).data ?? [];
  const categories = useQuery(categoriesQuery).data ?? [];
  const input = useRef<HTMLInputElement | null>(null);
  const categoryId = useId();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState("");
  const { run, busy } = useAdminAction([["photo-quotes"], ["admin"]]);

  const file = draft?.file ?? null;
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function choose(files: FileList | null) {
    const chosen = files?.[0];
    if (input.current) input.current.value = "";
    if (!chosen) return;
    const problem = photoQuoteFileProblem(chosen);
    if (problem) {
      toast.error(problem);
      return;
    }
    setDraft((d) =>
      d ? { ...d, file: chosen } : { title: "", quote_date: istDate(), category_id: NONE, currentUrl: "", file: chosen },
    );
  }

  function edit(p: PhotoQuote) {
    setDraft({ id: p.id, title: p.title, quote_date: p.quote_date, category_id: p.category_id ?? NONE, currentUrl: p.url, file: null });
  }

  async function save() {
    if (!draft) return;
    if (!draft.quote_date) {
      toast.error("Please choose a date.");
      return;
    }
    const details = {
      title: draft.title.trim(),
      quote_date: draft.quote_date,
      category_id: draft.category_id === NONE ? null : draft.category_id,
    };
    const done = await run(async () => {
      const uploaded = draft.file ? await uploadImage(draft.file, "photo-quotes") : null;
      try {
        if (draft.id) {
          const changes = uploaded ? { ...details, url: uploaded.url, storage_path: uploaded.path } : details;
          const rows = ok(await supabase.from("photo_quotes").update(changes).eq("id", draft.id).select("id"));
          if (rows.length === 0) throw new Error("This photo quote could not be saved.");
        } else {
          if (!uploaded) throw new Error("Please choose an image first.");
          ok(await supabase.from("photo_quotes").insert({ ...details, url: uploaded.url, storage_path: uploaded.path }).select("id"));
        }
      } catch (e) {
        if (uploaded) await removeImage(uploaded.url);
        throw e;
      }
      // The old picture is only removed once the new one is safely saved.
      if (uploaded && draft.currentUrl) await removeImage(draft.currentUrl);
    }, draft.id ? "Photo quote updated" : "Photo quote added");
    if (done) setDraft(null);
  }

  async function remove(p: PhotoQuote) {
    await run(async () => {
      const rows = ok(await supabase.from("photo_quotes").delete().eq("id", p.id).select("id"));
      if (rows.length === 0) throw new Error("This photo quote could not be deleted.");
      await removeImage(p.url);
    }, "Photo quote deleted");
  }

  const categoryName = (id: string | null) => categories.find((c) => c.id === id)?.name_en ?? "";
  const shownImage = preview || draft?.currentUrl || "";

  return (
    <div>
      <PageTitle
        title="Photo Quotes"
        description="Upload quote pictures (JPG, JPEG, PNG or WEBP) and give each a title, date and category. These are kept separate from your text quotes."
        action={
          <Button className="rounded-full" disabled={busy} onClick={() => input.current?.click()}>
            <ImagePlus /> Add photo quote
          </Button>
        }
      />
      <input
        ref={input}
        type="file"
        accept={PHOTO_QUOTE_ACCEPT}
        className="hidden"
        aria-label="Choose image"
        onChange={(e) => choose(e.target.files)}
      />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((p) => (
          <li key={p.id} className="card-sacred overflow-hidden">
            <img src={p.url} alt={p.title} loading="lazy" className="aspect-square w-full bg-muted object-contain" />
            <div className="p-2.5">
              <p className="truncate text-sm font-medium">{p.title || "Untitled"}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[formatQuoteDate(p.quote_date, "en"), categoryName(p.category_id)].filter(Boolean).join(" · ")}
              </p>
              <div className="mt-1 flex justify-end">
                <Button variant="ghost" size="icon" aria-label={`Edit ${p.title || "photo quote"}`} onClick={() => edit(p)}>
                  <Pencil />
                </Button>
                <ConfirmDelete title="Delete this photo quote?" description="The picture and its details will be removed permanently." onConfirm={() => void remove(p)} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      {items.length === 0 ? (
        <p className="card-sacred p-8 text-center text-muted-foreground">No photo quotes yet. Tap “Add photo quote” to upload your first one.</p>
      ) : null}

      <Dialog open={draft !== null} onOpenChange={(o) => (o || busy ? undefined : setDraft(null))}>
        <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{draft?.id ? "Edit photo quote" : "Add photo quote"}</DialogTitle>
            <DialogDescription>The title, date and category are shown with the picture.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                  {shownImage ? <img src={shownImage} alt="" className="size-full object-contain" /> : <ImagePlus className="size-6 text-muted-foreground" />}
                </div>
                <div className="min-w-0">
                  <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => input.current?.click()}>
                    <ImagePlus /> Replace image
                  </Button>
                  <p className="mt-1 text-xs text-muted-foreground">JPG, JPEG, PNG or WEBP, up to 15 MB.</p>
                </div>
              </div>
              <TextField label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
              <TextField label="Date" type="date" value={draft.quote_date} onChange={(v) => setDraft({ ...draft, quote_date: v })} />
              <div>
                <Label htmlFor={categoryId} className="mb-1.5 block">Category</Label>
                <Select value={draft.category_id} onValueChange={(v) => setDraft({ ...draft, category_id: v })}>
                  <SelectTrigger id={categoryId} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>No category</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name_en}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setDraft(null)}>Cancel</Button>
            <Button disabled={busy} onClick={() => void save()}>
              {busy ? <Loader2 className="animate-spin" /> : null} {draft?.id ? "Save changes" : "Save photo quote"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
