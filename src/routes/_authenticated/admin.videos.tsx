import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Upload } from "lucide-react";
import { useState } from "react";

import { ConfirmDelete, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { albumsQuery, adminVideosQuery, ok, type Video } from "@/lib/data";
import { removeImage, removeVideo, uploadVideo, uploadWithProgress } from "@/lib/upload";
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
  video_url: string;
  storage_path: string;
  thumbnail_url: string;
  category: string;
  sort_order: string;
  album_id: string;
  publish_at: string;
}

function localDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function newDraft(): Draft {
  return {
    id: null,
    title_en: "",
    title_hi: "",
    description_en: "",
    description_hi: "",
    youtube_url: "",
    video_url: "",
    storage_path: "",
    thumbnail_url: "",
    category: "",
    sort_order: "0",
    album_id: "",
    publish_at: localDateTime(new Date().toISOString()),
  };
}

function AdminVideos() {
  const videos = useQuery(adminVideosQuery).data ?? [];
  const albums = useQuery(albumsQuery).data ?? [];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const { run, busy } = useAdminAction([["videos"], ["albums"], ["admin"]]);

  function edit(v: Video) {
    setUploadError("");
    setDraft({
      id: v.id,
      title_en: v.title_en,
      title_hi: v.title_hi,
      description_en: v.description_en,
      description_hi: v.description_hi,
      youtube_url: v.youtube_url,
      video_url: v.video_url,
      storage_path: v.storage_path ?? "",
      thumbnail_url: v.thumbnail_url,
      category: v.category,
      sort_order: String(v.sort_order),
      album_id: v.album_id ?? "",
      publish_at: v.publish_at ? localDateTime(v.publish_at) : "",
    });
  }

  async function handleVideoUpload(file?: File) {
    if (!file || !draft) return;
    const extension = file.name.split(".").pop()?.toLowerCase();
    if (!["mp4", "webm"].includes(extension ?? "")) {
      setUploadError("Please select an MP4 or WebM video.");
      return;
    }
    setUploading(true);
    setProgress(0);
    setUploadError("");
    try {
      const uploaded = await uploadVideo(file, extension as "mp4" | "webm", setProgress);
      setDraft((current) => current ? {
        ...current,
        video_url: uploaded.url,
        storage_path: uploaded.path,
        youtube_url: "",
      } : current);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Video upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleThumbnailUpload(file?: File) {
    if (!file || !draft) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image for the thumbnail.");
      return;
    }
    setUploading(true);
    setProgress(0);
    setUploadError("");
    try {
      const uploaded = await uploadWithProgress(file, "gallery", setProgress);
      setDraft((current) => current ? { ...current, thumbnail_url: uploaded.url } : current);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Thumbnail upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    if (!draft) return;
    const values = {
      title_en: draft.title_en.trim(),
      title_hi: draft.title_hi.trim(),
      description_en: draft.description_en.trim(),
      description_hi: draft.description_hi.trim(),
      youtube_url: draft.youtube_url.trim(),
      video_url: draft.video_url,
      storage_path: draft.storage_path || null,
      thumbnail_url: draft.thumbnail_url.trim(),
      category: draft.category.trim(),
      sort_order: Number(draft.sort_order) || 0,
      album_id: draft.album_id || null,
      publish_at: draft.publish_at ? new Date(draft.publish_at).toISOString() : null,
    };

    const done = await run(async () => {
      if (!values.title_en) throw new Error("Add the video title.");
      if (!values.youtube_url && !values.video_url) {
        throw new Error("Add a YouTube link or upload a video file.");
      }
      if (values.youtube_url && !youtubeId(values.youtube_url)) {
        throw new Error("Paste a valid YouTube link.");
      }
      if (draft.id) {
        ok(await supabase.from("videos").update(values).eq("id", draft.id).select("id"));
      } else {
        ok(await supabase.from("videos").insert(values).select("id"));
      }
    }, "Video saved");

    if (done) setDraft(null);
  }

  async function deleteVideo(v: Video) {
    await run(async () => {
      ok(await supabase.from("videos").delete().eq("id", v.id).select("id"));
      if (v.video_url) await removeVideo(v.video_url);
      if (v.thumbnail_url) await removeImage(v.thumbnail_url);
    }, "Video removed");
  }

  return (
    <div>
      <PageTitle
        title="Videos & discourses"
        description="Manage YouTube videos and uploaded videos in your Gallery folders."
        action={
          <Button className="rounded-full" onClick={() => { setUploadError(""); setDraft(newDraft()); }}>
            <Plus /> Add video
          </Button>
        }
      />

      <ul className="flex flex-col gap-3">
        {videos.map((v) => {
          const id = youtubeId(v.youtube_url);
          const thumbnail = v.thumbnail_url || (id ? youtubeThumb(id) : "");
          const folder = albums.find((a) => a.id === v.album_id);
          return (
            <li key={v.id} className="card-sacred grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
              <div className="aspect-video w-28 shrink-0 overflow-hidden rounded-md bg-muted">
                {thumbnail ? <img src={thumbnail} alt="" loading="lazy" className="size-full object-cover" /> : null}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{v.title_en}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {v.video_url ? "Uploaded video" : "YouTube"} · {folder?.name_en || "Unassigned"}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {v.publish_at ? `Publication: ${new Date(v.publish_at).toLocaleString()}` : "Not scheduled"}
                </p>
              </div>
              <div className="flex shrink-0">
                <Button variant="ghost" size="icon" aria-label={`Edit ${v.title_en}`} onClick={() => edit(v)}>
                  <Pencil />
                </Button>
                <ConfirmDelete
                  title="Remove this video?"
                  description="The video will be removed from the app. An uploaded video and its thumbnail will also be removed from storage."
                  onConfirm={() => void deleteVideo(v)}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {videos.length === 0 ? <p className="card-sacred p-8 text-center text-muted-foreground">No videos yet.</p> : null}

      <Dialog open={draft !== null} onOpenChange={(open) => { if (!open && !uploading) setDraft(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{draft?.id ? "Edit video" : "Add video"}</DialogTitle>
            <DialogDescription>Add a YouTube link or upload an MP4/WebM video. You can place it inside an existing Gallery folder.</DialogDescription>
          </DialogHeader>

          {draft ? (
            <div className="flex flex-col gap-4">
              <div className="rounded-lg border p-3">
                <p className="mb-2 text-sm font-semibold">Upload video file (MP4 or WebM)</p>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-4 text-sm hover:bg-muted">
                  <Upload className="size-4" />
                  Choose video file
                  <input
                    type="file"
                    accept="video/mp4,video/webm,.mp4,.webm"
                    className="sr-only"
                    disabled={uploading}
                    onChange={(event) => void handleVideoUpload(event.target.files?.[0])}
                  />
                </label>
                {draft.video_url ? <p className="mt-2 break-all text-xs text-muted-foreground">Uploaded: {draft.storage_path}</p> : null}
                {uploading ? (
                  <div className="mt-3">
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-primary transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">Uploading: {Math.round(progress * 100)}%</p>
                  </div>
                ) : null}
              </div>

              <TextField label="YouTube link (optional)" value={draft.youtube_url} onChange={(v) => setDraft({ ...draft, youtube_url: v, video_url: v ? "" : draft.video_url, storage_path: v ? "" : draft.storage_path })} placeholder="https://www.youtube.com/watch?v=…" />

              <TextField label="Title (English)" value={draft.title_en} onChange={(v) => setDraft({ ...draft, title_en: v })} />
              <TextField label="Title (Hindi)" value={draft.title_hi} onChange={(v) => setDraft({ ...draft, title_hi: v })} />
              <TextField label="Description (English)" multiline value={draft.description_en} onChange={(v) => setDraft({ ...draft, description_en: v })} />
              <TextField label="Description (Hindi)" multiline value={draft.description_hi} onChange={(v) => setDraft({ ...draft, description_hi: v })} />
              <TextField label="Category" value={draft.category} onChange={(v) => setDraft({ ...draft, category: v })} hint="For example: Lectures, Discourses, Kirtan." />

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium" htmlFor="video-gallery-folder">Gallery folder</label>
                <select id="video-gallery-folder" className="h-10 rounded-md border bg-background px-3 text-sm" value={draft.album_id} onChange={(event) => setDraft({ ...draft, album_id: event.target.value })}>
                  <option value="">Unassigned Gallery</option>
                  {albums.map((album) => <option key={album.id} value={album.id}>{album.name_en}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Video thumbnail / cover image</label>
                {draft.thumbnail_url ? <img src={draft.thumbnail_url} alt="Video thumbnail preview" className="aspect-video w-48 rounded-md object-cover" /> : null}
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-3 text-sm hover:bg-muted">
                  <Upload className="size-4" /> Choose thumbnail image
                  <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(event) => void handleThumbnailUpload(event.target.files?.[0])} />
                </label>
              </div>

              <TextField label="Publication date and time" type="datetime-local" value={draft.publish_at} onChange={(v) => setDraft({ ...draft, publish_at: v })} hint="Use your local time. Leave empty to keep it unpublished." />
              <TextField label="Position" type="number" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} hint="Lower numbers appear first." />

              {uploadError ? <p role="alert" className="text-sm text-destructive">{uploadError}</p> : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button variant="outline" disabled={uploading} onClick={() => setDraft(null)}>Cancel</Button>
            <Button disabled={busy || uploading} onClick={() => void save()}>Save video</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
