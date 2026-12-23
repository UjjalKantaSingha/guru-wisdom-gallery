import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";

import { ConfirmDelete, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { ok, videosQuery, type Video } from "@/lib/data";
import { youtubeId, youtubeThumb } from "@/lib/youtube";

export const Route = createFileRoute("/_authenticated/admin/videos")({
  component: AdminVideos,
});

interface Draft {
  id: string | null;
  title_en: string;
  title_hi: string;
  description_en: string;
  description_hi: string;
  youtube_url: string;
  category: string;
  sort_order: string;
}

function AdminVideos() {
  const videos = useQuery(videosQuery).data ?? [];
  const [draft, setDraft] = useState<Draft | null>(null);
  const { run, busy } = useAdminAction([["videos"], ["admin"]]);

  function edit(v: Video) {
    setDraft({ id: v.id, title_en: v.title_en, title_hi: v.title_hi, description_en: v.description_en, description_hi: v.description_hi, youtube_url: v.youtube_url, category: v.category, sort_order: String(v.sort_order) });
  }

  async function save() {
    if (!draft) return;
    const values = {
      title_en: draft.title_en.trim(),
      title_hi: draft.title_hi.trim(),
      description_en: draft.description_en.trim(),
      description_hi: draft.description_hi.trim(),
      youtube_url: draft.youtube_url.trim(),
      category: draft.category.trim(),
      sort_order: Number(draft.sort_order) || 0,
    };
    const done = await run(async () => {
      if (!values.title_en) throw new Error("Add the video title");
      if (!youtubeId(values.youtube_url)) throw new Error("Paste a valid YouTube link");
      if (draft.id) ok(await supabase.from("videos").update(values).eq("id", draft.id).select("id"));
      else ok(await supabase.from("videos").insert(values).select("id"));
    });
    if (done) setDraft(null);
  }

  return (
    <div>
      <PageTitle
        title="Videos & discourses"
        description="Add YouTube links to lectures and discourses."
        action={
          <Button className="rounded-full" onClick={() => setDraft({ id: null, title_en: "", title_hi: "", description_en: "", description_hi: "", youtube_url: "", category: "", sort_order: "0" })}>
            <Plus /> Add video
          </Button>
        }
      />
      <ul className="flex flex-col gap-3">
        {videos.map((v) => {
          const id = youtubeId(v.youtube_url);
          return (
            <li key={v.id} className="card-sacred grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
              <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-muted">
                {id ? <img src={youtubeThumb(id)} alt="" loading="lazy" className="size-full object-cover" /> : null}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{v.title_en}</p>
                <p className="truncate text-sm text-muted-foreground">{v.category || "No category"}</p>
              </div>
              <div className="flex shrink-0">
                <Button variant="ghost" size="icon" aria-label={`Edit ${v.title_en}`} onClick={() => edit(v)}>
                  <Pencil />
                </Button>
                <ConfirmDelete
                  title="Remove this video?"
                  description="It will no longer appear in the app. The video on YouTube is not affected."
                  onConfirm={() => void run(async () => { ok(await supabase.from("videos").delete().eq("id", v.id).select("id")); }, "Video removed")}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {videos.length === 0 ? <p className="card-sacred p-8 text-center text-muted-foreground">No videos yet.</p> : null}

      <Dialog open={draft !== null} onOpenChange={(o) => (o ? undefined : setDraft(null))}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{draft?.id ? "Edit video" : "Add video"}</DialogTitle>
            <DialogDescription>Paste the link from YouTube and give it a title.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="flex flex-col gap-4">
              <TextField label="YouTube link" value={draft.youtube_url} onChange={(v) => setDraft({ ...draft, youtube_url: v })} placeholder="https://www.youtube.com/watch?v=…" />
              <TextField label="Title (English)" value={draft.title_en} onChange={(v) => setDraft({ ...draft, title_en: v })} />
              <TextField label="Title (Hindi)" value={draft.title_hi} onChange={(v) => setDraft({ ...draft, title_hi: v })} />
              <TextField label="Description (English)" multiline value={draft.description_en} onChange={(v) => setDraft({ ...draft, description_en: v })} />
              <TextField label="Description (Hindi)" multiline value={draft.description_hi} onChange={(v) => setDraft({ ...draft, description_hi: v })} />
              <TextField label="Category" value={draft.category} onChange={(v) => setDraft({ ...draft, category: v })} hint="For example: Lectures, Discourses, Kirtan." />
              <TextField label="Position" type="number" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} hint="Lower numbers appear first." />
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
            <Button disabled={busy} onClick={() => void save()}>Save video</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
