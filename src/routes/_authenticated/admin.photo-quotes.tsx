import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, Loader2, Pencil, RotateCcw, Upload, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { ConfirmDelete, PageTitle, StatusBadge, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { istDate } from "@/lib/daily";
import { adminPhotoQuotesQuery, categoriesQuery, ok, scheduledTextDatesQuery, type PhotoQuote } from "@/lib/data";
import {
  formatQuoteDate,
  PHOTO_QUOTE_ACCEPT,
  PHOTO_QUOTE_LANG_NAMES,
  PHOTO_QUOTE_LANGS,
  photoQuoteDates,
  photoQuoteFileProblem,
} from "@/lib/photo-quotes";
import {
  choiceFrom,
  dateProblem,
  DEFAULT_PUBLISH_TIME,
  formatIst,
  freeDates,
  istToIso,
  publishStatus,
  resolvePublishAt,
  type PublishMode,
} from "@/lib/schedule";
import type { Lang } from "@/lib/settings";
import { removeImage, uploadImage, uploadWithProgress, type Uploaded } from "@/lib/upload";

export const Route = createFileRoute("/_authenticated/admin/photo-quotes")({
  component: AdminPhotoQuotes,
});

const NONE = "none";

interface Draft {
  id: string;
  language: Lang;
  title: string;
  quote_date: string;
  category_id: string;
  currentUrl: string;
  publishAt: string | null;
  mode: PublishMode;
  time: string;
  /** Newly chosen picture, not uploaded until Save. */
  file: File | null;
}

/** A chosen picture waiting to be uploaded, with its own date and time. */
interface QueueItem {
  key: string;
  file: File;
  preview: string;
  language: Lang;
  title: string;
  date: string;
  time: string;
  state: "waiting" | "uploading" | "failed";
  progress: number;
  error: string;
}

function friendly(e: unknown): string {
  const message = e instanceof Error ? e.message : "The upload failed. Please try again.";
  return message.includes("duplicate key") ? "Another photo quote already uses this date in this language." : message;
}

function LanguageSelect({ id, label, value, disabled, onChange }: { id?: string; label?: string; value: Lang; disabled?: boolean; onChange: (l: Lang) => void }) {
  return (
    <Select value={value} disabled={disabled ?? false} onValueChange={(v) => onChange(v as Lang)}>
      <SelectTrigger {...(id ? { id } : {})} {...(label ? { "aria-label": label } : {})} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {PHOTO_QUOTE_LANGS.map((l) => (
          <SelectItem key={l} value={l}>{PHOTO_QUOTE_LANG_NAMES[l]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function AdminPhotoQuotes() {
  const queryClient = useQueryClient();
  const items = useQuery(adminPhotoQuotesQuery).data ?? [];
  const categories = useQuery(categoriesQuery).data ?? [];
  const textDates = new Set(useQuery(scheduledTextDatesQuery).data ?? []);
  const input = useRef<HTMLInputElement | null>(null);
  const categoryId = useId();
  const modeId = useId();
  const languageId = useId();
  /** The language being managed: filters the list and is given to newly chosen pictures. */
  const [language, setLanguage] = useState<Lang>("en");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [preview, setPreview] = useState("");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [asDrafts, setAsDrafts] = useState(false);
  const [uploading, setUploading] = useState(false);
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

  const shownItems = items.filter((p) => p.language === language);

  function choose(files: FileList | null) {
    const chosen = Array.from(files ?? []);
    if (input.current) input.current.value = "";
    if (chosen.length === 0) return;
    const good: File[] = [];
    for (const f of chosen) {
      const problem = photoQuoteFileProblem(f);
      if (problem) toast.error(`${f.name}: ${problem}`);
      else good.push(f);
    }
    if (draft) {
      const first = good[0];
      if (first) setDraft({ ...draft, file: first });
      return;
    }
    // Each picture gets the next day that has no daily quote in this language yet.
    const taken = new Set([
      ...photoQuoteDates(items, language),
      ...textDates,
      ...queue.filter((q) => q.language === language).map((q) => q.date),
    ]);
    const dates = freeDates(istDate(), good.length, taken);
    setQueue((q) => [
      ...q,
      ...good.map((f, i): QueueItem => ({
        key: crypto.randomUUID(),
        file: f,
        preview: URL.createObjectURL(f),
        language,
        title: "",
        date: dates[i] ?? "",
        time: DEFAULT_PUBLISH_TIME,
        state: "waiting",
        progress: 0,
        error: "",
      })),
    ]);
  }

  function patch(key: string, changes: Partial<QueueItem>) {
    setQueue((q) => q.map((x) => (x.key === key ? { ...x, ...changes } : x)));
  }

  function discard(item: QueueItem) {
    URL.revokeObjectURL(item.preview);
    setQueue((q) => q.filter((x) => x.key !== item.key));
  }

  function queueProblem(item: QueueItem): string | null {
    const others = new Set(queue.filter((q) => q.key !== item.key && q.language === item.language).map((q) => q.date));
    return (
      dateProblem(item.date, photoQuoteDates(items, item.language), textDates) ??
      (others.has(item.date) ? "Two pictures here have the same date and language." : null)
    );
  }

  // Pictures go up one after another, so a large selection never overloads a phone connection.
  async function uploadItems(list: QueueItem[]) {
    if (list.some((item) => queueProblem(item))) {
      toast.error("Please fix the dates marked in red first.");
      return;
    }
    setUploading(true);
    let saved = 0;
    let failed = 0;
    for (const item of list) {
      patch(item.key, { state: "uploading", progress: 0, error: "" });
      let uploaded: Uploaded | null = null;
      try {
        const publish_at = asDrafts ? null : istToIso(item.date, item.time);
        if (!asDrafts && !publish_at) throw new Error("Please choose a date and time.");
        uploaded = await uploadWithProgress(item.file, "photo-quotes", (f) => patch(item.key, { progress: f }));
        ok(
          await supabase
            .from("photo_quotes")
            .insert({ language: item.language, title: item.title.trim(), quote_date: item.date, publish_at, url: uploaded.url, storage_path: uploaded.path })
            .select("id"),
        );
        discard(item);
        saved += 1;
      } catch (e) {
        if (uploaded) await removeImage(uploaded.url);
        patch(item.key, { state: "failed", error: friendly(e) });
        failed += 1;
      }
    }
    await Promise.all([["photo-quotes"], ["admin"]].map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    setUploading(false);
    if (saved > 0) toast.success(`${saved} photo quote${saved === 1 ? "" : "s"} saved`);
    if (failed > 0) toast.error(`${failed} could not be uploaded. Tap Retry to try again.`);
  }

  function edit(p: PhotoQuote) {
    const choice = choiceFrom(p.publish_at, p.quote_date);
    setDraft({
      id: p.id,
      language: p.language as Lang,
      title: p.title,
      quote_date: p.quote_date,
      category_id: p.category_id ?? NONE,
      currentUrl: p.url,
      publishAt: p.publish_at,
      mode: choice.mode,
      time: choice.time,
      file: null,
    });
  }

  async function save() {
    if (!draft) return;
    const problem = dateProblem(draft.quote_date, photoQuoteDates(items, draft.language, draft.id), textDates);
    if (problem) {
      toast.error(problem);
      return;
    }
    const done = await run(async () => {
      const details = {
        language: draft.language,
        title: draft.title.trim(),
        quote_date: draft.quote_date,
        category_id: draft.category_id === NONE ? null : draft.category_id,
        publish_at: resolvePublishAt({ mode: draft.mode, date: draft.quote_date, time: draft.time }, draft.publishAt),
      };
      const uploaded = draft.file ? await uploadImage(draft.file, "photo-quotes") : null;
      try {
        const changes = uploaded ? { ...details, url: uploaded.url, storage_path: uploaded.path } : details;
        const rows = ok(await supabase.from("photo_quotes").update(changes).eq("id", draft.id).select("id"));
        if (rows.length === 0) throw new Error("This photo quote could not be saved.");
      } catch (e) {
        if (uploaded) await removeImage(uploaded.url);
        throw new Error(friendly(e));
      }
      // The old picture is only removed once the new one is safely saved.
      if (uploaded && draft.currentUrl) await removeImage(draft.currentUrl);
    }, "Photo quote updated");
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
  const failedItems = queue.filter((q) => q.state === "failed");

  return (
    <div>
      <PageTitle
        title="Photo Quotes"
        description="Choose a language, then upload quote pictures (JPG, JPEG, PNG or WEBP) and give each its own date and time. A date can have one picture in each language, and visitors only see the one in theirs. All times are India time (IST)."
        action={
          <Button className="rounded-full" disabled={busy || uploading} onClick={() => input.current?.click()}>
            <ImagePlus /> Add photo quotes
          </Button>
        }
      />
      <div role="group" aria-label="Photo quote language" className="mb-6 grid grid-cols-3 gap-1 rounded-full border border-border bg-card p-1 sm:max-w-md">
        {PHOTO_QUOTE_LANGS.map((l) => (
          <button
            key={l}
            type="button"
            aria-pressed={language === l}
            onClick={() => setLanguage(l)}
            className={`min-w-0 truncate rounded-full px-2 py-1.5 text-sm font-semibold transition-colors ${language === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {PHOTO_QUOTE_LANG_NAMES[l]} ({items.filter((p) => p.language === l).length})
          </button>
        ))}
      </div>
      <input
        ref={input}
        type="file"
        multiple={draft === null}
        accept={PHOTO_QUOTE_ACCEPT}
        className="hidden"
        aria-label="Choose images"
        onChange={(e) => choose(e.target.files)}
      />

      {queue.length > 0 ? (
        <section className="card-sacred mb-6 p-4" aria-label="Pictures to upload">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <h2 className="truncate font-display text-xl font-semibold">{queue.length} to upload</h2>
            <label className="flex shrink-0 items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-primary" checked={asDrafts} disabled={uploading} onChange={(e) => setAsDrafts(e.target.checked)} />
              Save as drafts
            </label>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {asDrafts
              ? "Drafts stay hidden until you publish or schedule them."
              : "Each picture is published at its date and time. A time that has already passed publishes straight away."}
          </p>
          <ul className="mt-3 flex flex-col gap-3">
            {queue.map((item, i) => {
              const problem = queueProblem(item);
              return (
                <li key={item.key} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border border-border p-2.5">
                  <img src={item.preview} alt="" className="size-20 shrink-0 rounded-md bg-muted object-contain" />
                  <div className="flex min-w-0 flex-col gap-2">
                    <Input aria-label={`Title ${i + 1}`} placeholder="Title (optional)" value={item.title} disabled={uploading} onChange={(e) => patch(item.key, { title: e.target.value })} />
                    <LanguageSelect label={`Language ${i + 1}`} value={item.language} disabled={uploading} onChange={(l) => patch(item.key, { language: l })} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input aria-label={`Date ${i + 1}`} type="date" value={item.date} disabled={uploading} aria-invalid={problem !== null} onChange={(e) => patch(item.key, { date: e.target.value })} />
                      {asDrafts ? null : (
                        <Input aria-label={`Time ${i + 1}`} type="time" value={item.time} disabled={uploading} onChange={(e) => patch(item.key, { time: e.target.value })} />
                      )}
                    </div>
                    {problem ? <p className="text-xs text-destructive">{problem}</p> : null}
                    {item.state === "uploading" ? <Progress value={Math.round(item.progress * 100)} aria-label="Upload progress" /> : null}
                    {item.state === "failed" ? <p className="text-xs text-destructive">{item.error}</p> : null}
                    <div className="flex justify-end gap-1">
                      {item.state === "failed" ? (
                        <Button variant="outline" size="sm" disabled={uploading} onClick={() => void uploadItems([item])}>
                          <RotateCcw /> Retry
                        </Button>
                      ) : null}
                      <Button variant="ghost" size="sm" disabled={uploading} onClick={() => discard(item)}>
                        <X /> Remove
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <Button className="mt-3 w-full rounded-full" disabled={uploading} onClick={() => void uploadItems(queue)}>
            {uploading ? <Loader2 className="animate-spin" /> : <Upload />}
            {uploading ? "Uploading…" : failedItems.length === queue.length ? "Retry all" : asDrafts ? "Upload as drafts" : "Upload and schedule"}
          </Button>
        </section>
      ) : null}

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {shownItems.map((p) => {
          const status = publishStatus(p.publish_at);
          return (
            <li key={p.id} className="card-sacred overflow-hidden">
              <img src={p.url} alt={p.title} loading="lazy" className="aspect-square w-full bg-muted object-contain" />
              <div className="p-2.5">
                <StatusBadge status={status} />
                <p className="mt-1.5 truncate text-sm font-medium">{p.title || "Untitled"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[formatQuoteDate(p.quote_date, "en"), categoryName(p.category_id)].filter(Boolean).join(" · ")}
                </p>
                {status === "scheduled" && p.publish_at ? (
                  <p className="truncate text-xs text-muted-foreground">Publishes {formatIst(p.publish_at)}</p>
                ) : null}
                <div className="mt-1 flex justify-end">
                  <Button variant="ghost" size="icon" aria-label={`Edit ${p.title || "photo quote"}`} onClick={() => edit(p)}>
                    <Pencil />
                  </Button>
                  <ConfirmDelete title="Delete this photo quote?" description="The picture and its details will be removed permanently." onConfirm={() => void remove(p)} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {shownItems.length === 0 && queue.length === 0 ? (
        <p className="card-sacred p-8 text-center text-muted-foreground">No {PHOTO_QUOTE_LANG_NAMES[language]} photo quotes yet. Tap “Add photo quotes” to upload one or many.</p>
      ) : null}

      <Dialog open={draft !== null} onOpenChange={(o) => (o || busy ? undefined : setDraft(null))}>
        <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Edit photo quote</DialogTitle>
            <DialogDescription>Change the details, the picture or when it is published. Times are India time (IST).</DialogDescription>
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
              <div>
                <Label htmlFor={languageId} className="mb-1.5 block">Language</Label>
                <LanguageSelect id={languageId} value={draft.language} onChange={(l) => setDraft({ ...draft, language: l })} />
              </div>
              <TextField label="Daily Quote date" type="date" value={draft.quote_date} onChange={(v) => setDraft({ ...draft, quote_date: v })} />
              <div>
                <Label htmlFor={modeId} className="mb-1.5 block">Publishing</Label>
                <Select value={draft.mode} onValueChange={(v) => setDraft({ ...draft, mode: v as PublishMode })}>
                  <SelectTrigger id={modeId} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft (hidden)</SelectItem>
                    <SelectItem value="now">{publishStatus(draft.publishAt) === "published" ? "Published" : "Publish now"}</SelectItem>
                    <SelectItem value="schedule">Schedule for the date above</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {draft.mode === "schedule" ? (
                <TextField label="Time (India time)" type="time" value={draft.time} onChange={(v) => setDraft({ ...draft, time: v })} />
              ) : null}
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
              {busy ? <Loader2 className="animate-spin" /> : null} Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
