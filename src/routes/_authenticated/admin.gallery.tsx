import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { FolderPlus, ImagePlus, Loader2, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

import { ConfirmDelete, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { albumsQuery, adminVideosQuery, ok, photosQuery, type Album, type Photo } from "@/lib/data";
import { removeImage, removeVideo, uploadImage } from "@/lib/upload";

export const Route = createFileRoute("/_authenticated/admin/gallery")({
  component: AdminGallery,
});

interface FolderDraft {
  id: string | null;
  name_en: string;
  name_hi: string;
  description_en: string;
  description_hi: string;
  sort_order: string;
  is_public: boolean;
  cover_url: string;
  cover_storage_path: string;
}

interface PhotoDraft {
  id: string;
  caption_en: string;
  caption_hi: string;
  caption_bn: string;
  description_en: string;
  description_hi: string;
  description_bn: string;
  album_id: string;
}

function AdminGallery() {
  const albums = useQuery(albumsQuery).data ?? [];
  const photos = useQuery(photosQuery).data ?? [];
  const videos = useQuery(adminVideosQuery).data ?? [];
  const input = useRef<HTMLInputElement | null>(null);
  const coverInput = useRef<HTMLInputElement | null>(null);
  const replaceInput = useRef<HTMLInputElement | null>(null);

  const [folderDraft, setFolderDraft] = useState<FolderDraft | null>(null);
  const [photoDraft, setPhotoDraft] = useState<PhotoDraft | null>(null);
  const [replacingPhoto, setReplacingPhoto] = useState<Photo | null>(null);
  const [deletingAlbum, setDeletingAlbum] = useState<Album | null>(null);
  const [deleteChoice, setDeleteChoice] = useState<"keep" | "delete">("keep");

  const { run, busy } = useAdminAction([["albums"], ["photos"], ["videos"], ["admin"]]);

  function newFolder() {
    setFolderDraft({
      id: null,
      name_en: "",
      name_hi: "",
      description_en: "",
      description_hi: "",
      sort_order: String(albums.length),
      is_public: true,
      cover_url: "",
      cover_storage_path: "",
    });
  }

  function editFolder(a: Album) {
    setFolderDraft({
      id: a.id,
      name_en: a.name_en,
      name_hi: a.name_hi,
      description_en: a.description_en,
      description_hi: a.description_hi,
      sort_order: String(a.sort_order),
      is_public: a.is_public,
      cover_url: a.cover_url,
      cover_storage_path: a.cover_storage_path ?? "",
    });
  }

  async function uploadCover(file: File | undefined) {
    if (!file || !folderDraft) return;
    await run(async () => {
      const uploaded = await uploadImage(file, "gallery-covers");
      setFolderDraft((current) => current ? {
        ...current,
        cover_url: uploaded.url,
        cover_storage_path: uploaded.path,
      } : null);
    }, "Cover photo uploaded");
    if (coverInput.current) coverInput.current.value = "";
  }

  async function saveFolder() {
    if (!folderDraft) return;
    const values = {
      name_en: folderDraft.name_en.trim(),
      name_hi: folderDraft.name_hi.trim(),
      description_en: folderDraft.description_en.trim(),
      description_hi: folderDraft.description_hi.trim(),
      sort_order: Number(folderDraft.sort_order) || 0,
      is_public: folderDraft.is_public,
      cover_url: folderDraft.cover_url,
      cover_storage_path: folderDraft.cover_storage_path || null,
    };

    const done = await run(async () => {
      if (!values.name_en) throw new Error("Please enter the folder name in English.");
      if (folderDraft.id) {
        ok(await supabase.from("albums").update(values).eq("id", folderDraft.id).select("id"));
      } else {
        ok(await supabase.from("albums").insert(values).select("id"));
      }
    }, folderDraft.id ? "Folder updated" : "Folder created");

    if (done) setFolderDraft(null);
  }

  async function deleteFolder() {
    const folder = deletingAlbum;
    if (!folder) return;

    const done = await run(async () => {
      const folderPhotos = photos.filter((p) => p.album_id === folder.id);
      const folderVideos = videos.filter((v) => v.album_id === folder.id);

      if (deleteChoice === "keep") {
        ok(await supabase.from("photos").update({ album_id: null }).eq("album_id", folder.id));
        ok(await supabase.from("videos").update({ album_id: null }).eq("album_id", folder.id));
      } else {
        ok(await supabase.from("photos").delete().eq("album_id", folder.id));
        ok(await supabase.from("videos").delete().eq("album_id", folder.id));

        await Promise.all([
          ...folderPhotos.map((p) => removeImage(p.url)),
          ...folderVideos.map((v) => removeVideo(v.video_url)),
        ]);
      }

      ok(await supabase.from("albums").delete().eq("id", folder.id).select("id"));
    }, deleteChoice === "keep" ? "Folder deleted. Media moved to Unassigned Gallery." : "Folder and its media deleted.");

    if (done) setDeletingAlbum(null);
  }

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

  async function replacePhoto(file: File | undefined) {
    const target = replacingPhoto;
    if (!file || !target) return;

    await run(async () => {
      const uploaded = await uploadImage(file, "gallery");
      try {
        ok(await supabase.from("photos").update({
          url: uploaded.url,
          storage_path: uploaded.path,
        }).eq("id", target.id).select("id"));
      } catch (error) {
        await removeImage(uploaded.url);
        throw error;
      }
      await removeImage(target.url);
    }, "Photograph replaced");

    setReplacingPhoto(null);
    if (replaceInput.current) replaceInput.current.value = "";
  }

  async function remove(p: Photo) {
    await run(async () => {
      ok(await supabase.from("photos").delete().eq("id", p.id).select("id"));
      await removeImage(p.url);
    }, "Photograph deleted");
  }

  async function savePhoto() {
    if (!photoDraft) return;
    const done = await run(async () => {
      ok(await supabase.from("photos").update({
        caption_en: photoDraft.caption_en.trim(),
        caption_hi: photoDraft.caption_hi.trim(),
        caption_bn: photoDraft.caption_bn.trim(),
        description_en: photoDraft.description_en.trim(),
        description_hi: photoDraft.description_hi.trim(),
        description_bn: photoDraft.description_bn.trim(),
        album_id: photoDraft.album_id || null,
      }).eq("id", photoDraft.id).select("id"));
    }, "Photograph updated");

    if (done) setPhotoDraft(null);
  }

  return (
    <div>
      <PageTitle
        title="Gallery & Folders"
        description="Create folders and organise photographs. You can also manage folder visibility."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-full" onClick={newFolder}>
              <FolderPlus /> New folder
            </Button>
            <Button className="rounded-full" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />} Upload photos
            </Button>
          </div>
        }
      />

      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label="Upload photos"
        onChange={(e) => void upload(e.target.files)}
      />

      <input
        ref={replaceInput}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label="Replace photograph"
        onChange={(e) => void replacePhoto(e.target.files?.[0])}
      />

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">Folders</h2>
        {albums.length ? (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {albums.map((a) => (
              <li key={a.id} className="card-sacred flex flex-col gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-semibold">{a.name_en}</h3>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-xs ${a.is_public ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                      {a.is_public ? "Public" : "Hidden"}
                    </span>
                  </div>
                  {a.name_hi ? <p className="text-sm text-muted-foreground">{a.name_hi}</p> : null}
                  {a.description_en ? <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{a.description_en}</p> : null}
                  <p className="mt-2 text-xs text-muted-foreground">
                    {photos.filter((p) => p.album_id === a.id).length} photos · {videos.filter((v) => v.album_id === a.id).length} videos
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => editFolder(a)}>
                    <Pencil /> Edit folder
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => { setDeletingAlbum(a); setDeleteChoice("keep"); }}>
                    <Trash2 /> Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card-sacred p-6 text-center text-muted-foreground">No folders created yet.</p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Photographs</h2>
        {photos.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p) => (
              <li key={p.id} className="card-sacred overflow-hidden">
                <img src={p.url} alt={p.caption_en} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                <div className="p-2">
                  <p className="truncate text-sm text-muted-foreground">{p.caption_en || p.caption_hi || "No caption"}</p>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {albums.find((a) => a.id === p.album_id)?.name_en ?? "Unassigned Gallery"}
                  </p>
                  <div className="mt-1 flex justify-end">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Replace photograph"
                      title="Replace photo"
                      disabled={busy}
                      onClick={() => {
                        setReplacingPhoto(p);
                        replaceInput.current?.click();
                      }}
                    >
                      <RefreshCw />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Edit photograph"
                      onClick={() => setPhotoDraft({
                        id: p.id,
                        caption_en: p.caption_en,
                        caption_hi: p.caption_hi,
                        caption_bn: p.caption_bn ?? "",
                        description_en: p.description_en,
                        description_hi: p.description_hi,
                        description_bn: p.description_bn ?? "",
                        album_id: p.album_id ?? "",
                      })}
                    >
                      <Pencil />
                    </Button>
                    <ConfirmDelete
                      title="Delete this photograph?"
                      description="It will be removed from the gallery permanently."
                      onConfirm={() => void remove(p)}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="card-sacred p-8 text-center text-muted-foreground">No photographs yet.</p>
        )}
      </section>

      <Dialog open={folderDraft !== null} onOpenChange={(open) => { if (!open) setFolderDraft(null); }}>
        <DialogContent className="max-h-[90dvh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{folderDraft?.id ? "Edit folder" : "Create folder"}</DialogTitle>
            <DialogDescription>Folder names and descriptions can be shown in the public Gallery.</DialogDescription>
          </DialogHeader>
          {folderDraft ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium">Folder cover photo</label>
                {folderDraft.cover_url ? (
                  <img src={folderDraft.cover_url} alt="Folder cover" className="h-36 w-full rounded-lg object-cover" />
                ) : (
                  <p className="text-sm text-muted-foreground">No cover photo selected.</p>
                )}
                <input
                  ref={coverInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void uploadCover(e.target.files?.[0])}
                />
                <Button type="button" variant="outline" disabled={busy} onClick={() => coverInput.current?.click()}>
                  <ImagePlus /> Upload / Change cover
                </Button>
              </div>
              <TextField label="Folder name (English)" value={folderDraft.name_en} onChange={(v) => setFolderDraft({ ...folderDraft, name_en: v })} />
              <TextField label="Folder name (Hindi)" value={folderDraft.name_hi} onChange={(v) => setFolderDraft({ ...folderDraft, name_hi: v })} />
              <TextField label="Description (English)" multiline value={folderDraft.description_en} onChange={(v) => setFolderDraft({ ...folderDraft, description_en: v })} />
              <TextField label="Description (Hindi)" multiline value={folderDraft.description_hi} onChange={(v) => setFolderDraft({ ...folderDraft, description_hi: v })} />
              <TextField label="Display order" type="number" value={folderDraft.sort_order} onChange={(v) => setFolderDraft({ ...folderDraft, sort_order: v })} hint="Lower numbers appear first." />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={folderDraft.is_public} onChange={(e) => setFolderDraft({ ...folderDraft, is_public: e.target.checked })} />
                Show this folder in public Gallery
              </label>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setFolderDraft(null)}>Cancel</Button>
            <Button disabled={busy} onClick={() => void saveFolder()}>{busy ? <Loader2 className="animate-spin" /> : null} Save folder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={photoDraft !== null} onOpenChange={(open) => { if (!open) setPhotoDraft(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit photograph</DialogTitle>
            <DialogDescription>Update captions and choose which folder contains this photograph.</DialogDescription>
          </DialogHeader>
          {photoDraft ? (
            <div className="flex flex-col gap-4">
              <TextField label="Caption (English)" value={photoDraft.caption_en} onChange={(v) => setPhotoDraft({ ...photoDraft, caption_en: v })} />
              <TextField label="Caption (Hindi)" value={photoDraft.caption_hi} onChange={(v) => setPhotoDraft({ ...photoDraft, caption_hi: v })} />
              <TextField label="Caption (Bengali)" value={photoDraft.caption_bn} onChange={(v) => setPhotoDraft({ ...photoDraft, caption_bn: v })} />
              <TextField label="Description (English)" multiline value={photoDraft.description_en} onChange={(v) => setPhotoDraft({ ...photoDraft, description_en: v })} />
              <TextField label="Description (Hindi)" multiline value={photoDraft.description_hi} onChange={(v) => setPhotoDraft({ ...photoDraft, description_hi: v })} />
              <TextField label="Description (Bengali)" multiline value={photoDraft.description_bn} onChange={(v) => setPhotoDraft({ ...photoDraft, description_bn: v })} />
              <div>
                <label className="mb-1.5 block text-sm font-medium">Folder</label>
                <select
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={photoDraft.album_id}
                  onChange={(e) => setPhotoDraft({ ...photoDraft, album_id: e.target.value })}
                >
                  <option value="">Unassigned Gallery</option>
                  {albums.map((a) => <option key={a.id} value={a.id}>{a.name_en}</option>)}
                </select>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPhotoDraft(null)}>Cancel</Button>
            <Button disabled={busy} onClick={() => void savePhoto()}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deletingAlbum !== null} onOpenChange={(open) => { if (!open) setDeletingAlbum(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete folder?</DialogTitle>
            <DialogDescription>
              Choose what should happen to the photographs and videos inside “{deletingAlbum?.name_en}”.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3">
              <input type="radio" name="folder-delete-choice" checked={deleteChoice === "keep"} onChange={() => setDeleteChoice("keep")} className="mt-1" />
              <span>
                <span className="block font-medium">Keep photos & videos</span>
                <span className="text-sm text-muted-foreground">Delete only the folder. Its media will move to Unassigned Gallery.</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-destructive/40 p-3">
              <input type="radio" name="folder-delete-choice" checked={deleteChoice === "delete"} onChange={() => setDeleteChoice("delete")} className="mt-1" />
              <span>
                <span className="block font-medium text-destructive">Delete photos & videos too</span>
                <span className="text-sm text-muted-foreground">Permanently remove the folder and its media.</span>
              </span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingAlbum(null)}>Cancel</Button>
            <Button variant="destructive" disabled={busy} onClick={() => void deleteFolder()}>
              {busy ? <Loader2 className="animate-spin" /> : null} Confirm delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
