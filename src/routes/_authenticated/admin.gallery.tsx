import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, Loader2, Pencil } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDelete, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { ok, photosQuery, type Photo } from "@/lib/data";
import { removeImage, uploadImage } from "@/lib/upload";

export const Route = createFileRoute("/_authenticated/admin/gallery")({
  component: AdminGallery,
});

interface Draft {
  id: string;
  caption_en: string;
  caption_hi: string;
}

function AdminGallery() {
  const photos = useQuery(photosQuery).data ?? [];
  const input = useRef<HTMLInputElement | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const { run, busy } = useAdminAction([["photos"], ["admin"]]);

  async function upload(files: FileList | null) {
    const list = Array.from(files ?? []);
    if (list.length === 0) return;
    await run(async () => {
      for (const file of list) {
        const { url, path } = await uploadImage(file, "gallery");
        ok(await supabase.from("photos").insert({ url, storage_path: path }).select("id"));
      }
    }, list.length === 1 ? "Photograph added" : `${list.length} photographs added`);
    if (input.current) input.current.value = "";
  }

  async function remove(p: Photo) {
    await run(async () => {
      ok(await supabase.from("photos").delete().eq("id", p.id).select("id"));
      await removeImage(p.url);
    }, "Photograph deleted");
  }

  async function save() {
    if (!draft) return;
    const done = await run(async () => {
      ok(
        await supabase
          .from("photos")
          .update({ caption_en: draft.caption_en.trim(), caption_hi: draft.caption_hi.trim() })
          .eq("id", draft.id)
          .select("id"),
      );
    });
    if (done) setDraft(null);
  }

  return (
    <div>
      <PageTitle
        title="Gallery"
        description="Upload photographs and add captions. You can select several at once."
        action={
          <Button className="rounded-full" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} Upload photos
          </Button>
        }
      />
      <input ref={input} type="file" accept="image/*" multiple className="hidden" aria-label="Upload photos" onChange={(e) => void upload(e.target.files)} />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p) => (
          <li key={p.id} className="card-sacred overflow-hidden">
            <img src={p.url} alt={p.caption_en} loading="lazy" className="aspect-[4/5] w-full object-cover" />
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1 p-2">
              <p className="truncate text-sm text-muted-foreground">{p.caption_en || p.caption_hi || "No caption"}</p>
              <div className="flex shrink-0">
                <Button variant="ghost" size="icon-sm" aria-label="Edit caption" onClick={() => setDraft({ id: p.id, caption_en: p.caption_en, caption_hi: p.caption_hi })}>
                  <Pencil />
                </Button>
                <ConfirmDelete title="Delete this photograph?" description="It will be removed from the gallery permanently." onConfirm={() => void remove(p)} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      {photos.length === 0 ? <p className="card-sacred p-8 text-center text-muted-foreground">No photographs yet.</p> : null}

      <Dialog open={draft !== null} onOpenChange={(o) => (o ? undefined : setDraft(null))}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Edit caption</DialogTitle>
            <DialogDescription>Shown under the photograph in the gallery.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="flex flex-col gap-4">
              <TextField label="Caption (English)" value={draft.caption_en} onChange={(v) => setDraft({ ...draft, caption_en: v })} />
              <TextField label="Caption (Hindi)" value={draft.caption_hi} onChange={(v) => setDraft({ ...draft, caption_hi: v })} />
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
            <Button disabled={busy} onClick={() => void save()}>Save caption</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
