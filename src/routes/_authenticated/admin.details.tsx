import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { ImageField, PageTitle, TextField, useAdminAction } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/hooks/use-settings";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { ok } from "@/lib/data";
import type { Identity } from "@/lib/settings";

export const Route = createFileRoute("/_authenticated/admin/details")({
  component: AdminDetails,
});

function AdminDetails() {
  const settings = useSettings();
  const [draft, setDraft] = useState<Identity>(settings.identity);
  const { run, busy } = useAdminAction([["settings"]]);
  const set = (patch: Partial<Identity>) => setDraft((d) => ({ ...d, ...patch }));
  const changed = JSON.stringify(draft) !== JSON.stringify(settings.identity);

  async function save() {
    await run(async () => {
      if (!draft.appName.trim()) throw new Error("Add the app name");
      if (!draft.guruName.trim()) throw new Error("Add your Guru's name");
      const data = { ...settings, identity: draft } as unknown as NonNullable<Json>;
      ok(await supabase.from("app_settings").upsert({ id: 1, data, updated_at: new Date().toISOString() }).select("id"));
    }, "Changes saved");
  }

  return (
    <div className="max-w-2xl">
      <PageTitle title="App details" description="The names, words and photograph shown across the app." />
      <div className="card-sacred flex flex-col gap-5 p-5 sm:p-6">
        <TextField label="App name" value={draft.appName} onChange={(v) => set({ appName: v })} />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="App subtitle (English)" value={draft.subtitle} onChange={(v) => set({ subtitle: v })} />
          <TextField label="App subtitle (Hindi)" value={draft.subtitleHi} onChange={(v) => set({ subtitleHi: v })} />
          <TextField label="App subtitle (Bengali)" value={draft.subtitleBn} onChange={(v) => set({ subtitleBn: v })} />
          <TextField label="Guru's name (English)" value={draft.guruName} onChange={(v) => set({ guruName: v })} />
          <TextField label="Guru's name (Hindi)" value={draft.guruNameHi} onChange={(v) => set({ guruNameHi: v })} />
          <TextField label="Guru's name (Bengali)" value={draft.guruNameBn} onChange={(v) => set({ guruNameBn: v })} />
          <TextField label="Guru's title (English)" value={draft.guruTitle} onChange={(v) => set({ guruTitle: v })} />
          <TextField label="Guru's title (Hindi)" value={draft.guruTitleHi} onChange={(v) => set({ guruTitleHi: v })} />
          <TextField label="Guru's title (Bengali)" value={draft.guruTitleBn} onChange={(v) => set({ guruTitleBn: v })} />
        </div>
        <TextField label="Introduction (English)" multiline value={draft.introEn} onChange={(v) => set({ introEn: v })} />
        <TextField label="Introduction (Hindi)" multiline value={draft.introHi} onChange={(v) => set({ introHi: v })} />
        <TextField label="Introduction (Bengali)" multiline value={draft.introBn} onChange={(v) => set({ introBn: v })} />
        <div className="border-t border-border/70 pt-5">
          <h2 className="font-display text-xl font-semibold">Guru's Biography</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Write and edit the biography separately in all three languages.
          </p>
        </div>
        <TextField label="Biography (English)" multiline value={draft.biographyEn} onChange={(v) => set({ biographyEn: v })} />
        <TextField label="Biography (Hindi)" multiline value={draft.biographyHi} onChange={(v) => set({ biographyHi: v })} />
        <TextField label="Biography (Bengali)" multiline value={draft.biographyBn} onChange={(v) => set({ biographyBn: v })} />
        <ImageField
          label="Guru's profile photograph"
          folder="profile"
          value={draft.guruPhotoUrl}
          onChange={(url) => set({ guruPhotoUrl: url })}
          hint="A square photograph works best. Remember to save after uploading."
        />
        <div className="flex flex-wrap gap-3">
          <Button className="rounded-full" disabled={busy || !changed} onClick={() => void save()}>Save changes</Button>
          <Button variant="outline" className="rounded-full" disabled={!changed} onClick={() => setDraft(settings.identity)}>Reset changes</Button>
        </div>
      </div>
    </div>
  );
}
