import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { AlignCenter, AlignLeft, AlignRight, Download, Search, Share2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { PosterCanvas } from "@/components/PosterCanvas";
import { SectionHeader } from "@/components/SectionHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/hooks/use-settings";
import { istDate } from "@/lib/daily";
import {
  dailyQuoteQuery,
  isUuid,
  photosQuery,
  posterTemplatesQuery,
  quoteByIdQuery,
  quotePickerQuery,
  settingsQuery,
} from "@/lib/data";
import { pageHead } from "@/lib/head";
import { normalizePoster, POSTER_ASPECTS, POSTER_FONTS, type PosterAspect, type PosterConfig } from "@/lib/poster";
import { usePrefs } from "@/lib/prefs";
import { downloadBlob, shareFile } from "@/lib/share";

export const Route = createFileRoute("/poster")({
  validateSearch: (s: Record<string, unknown>): { quote?: string } => {
    const quote = s["quote"];
    return typeof quote === "string" && quote ? { quote } : {};
  },
  loader: async ({ context: { queryClient } }) => {
    const date = istDate();
    const [settings] = await Promise.all([
      queryClient.ensureQueryData(settingsQuery),
      queryClient.ensureQueryData(posterTemplatesQuery),
      queryClient.ensureQueryData(photosQuery),
      queryClient.ensureQueryData(dailyQuoteQuery(date)),
    ]);
    return { appName: settings.identity.appName, date };
  },
  head: ({ loaderData }) =>
    pageHead(loaderData?.appName, "Poster Creator", "Create beautiful quote posters to download in HD and share."),
  component: PosterPage,
  errorComponent: () => <p className="p-8 text-center text-muted-foreground">The poster creator could not load. Please refresh.</p>,
  notFoundComponent: () => <p className="p-8 text-center text-muted-foreground">Page not found.</p>,
});

function toBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the poster image"))), "image/png"),
  );
}

function PosterPage() {
  const { date } = Route.useLoaderData();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { identity } = useSettings();
  const { t, pick } = usePrefs();
  const templates = useSuspenseQuery(posterTemplatesQuery).data.filter((tpl) => tpl.is_active);
  const photos = useSuspenseQuery(photosQuery).data.filter((p) => p.use_for_posters);
  const daily = useSuspenseQuery(dailyQuoteQuery(date)).data;
  const quoteId = isUuid(search.quote) ? search.quote : "";
  const chosen = useQuery({ ...quoteByIdQuery(quoteId), enabled: quoteId !== "" });
  const quote = quoteId ? (chosen.data ?? null) : daily.quote;

  const [tplId, setTplId] = useState(templates[0]?.id ?? "");
  const [custom, setCustom] = useState<Partial<PosterConfig>>({});
  const [bgPhoto, setBgPhoto] = useState("");
  const [aspect, setAspect] = useState<PosterAspect>("portrait");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [busy, setBusy] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const picker = useQuery({ ...quotePickerQuery(term), enabled: pickerOpen });

  const template = templates.find((tpl) => tpl.id === tplId) ?? templates[0];
  const config: PosterConfig = { ...normalizePoster(template?.config), ...custom };
  const text = quote ? pick(quote.text_en, quote.text_hi) : "";
  const guru = pick(identity.guruName, identity.guruNameHi);
  const set = (patch: Partial<PosterConfig>) => setCustom((c) => ({ ...c, ...patch }));

  async function download() {
    if (!canvasRef.current) return;
    setBusy(true);
    try {
      downloadBlob(await toBlob(canvasRef.current), "quote-poster.png");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Download failed");
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!canvasRef.current) return;
    setBusy(true);
    try {
      const blob = await toBlob(canvasRef.current);
      if (!(await shareFile(blob, "quote-poster.png", identity.appName))) {
        downloadBlob(blob, "quote-poster.png");
        toast(t("shareFailed"), { description: t("download") });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Sharing failed");
    } finally {
      setBusy(false);
    }
  }

  const chip = (on: boolean) =>
    `rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"}`;

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 pt-8">
        <SectionHeader title={t("createPoster")} />
        <p className="-mt-2 mb-6 text-center text-muted-foreground">{t("posterIntro")}</p>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-md lg:sticky lg:top-24 lg:self-start">
            <PosterCanvas
              config={config}
              text={text}
              attribution={guru}
              footer={identity.appName}
              aspect={aspect}
              backgroundUrl={bgPhoto || undefined}
              canvasRef={canvasRef}
            />
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Button size="lg" className="rounded-full" disabled={busy || !text} onClick={() => void download()}>
                <Download /> {t("downloadHd")}
              </Button>
              <Button size="lg" variant="outline" className="rounded-full" disabled={busy || !text} onClick={() => void share()}>
                <Share2 /> {t("share")}
              </Button>
            </div>
          </div>

          <div className="card-sacred flex flex-col gap-6 p-5 sm:p-6">
            <div>
              <Label className="mb-2 block">{t("chooseQuote")}</Label>
              <p className="rounded-lg bg-muted p-3 font-display text-lg leading-snug">{text || t("noQuotes")}</p>
              <Button variant="outline" size="sm" className="mt-2 rounded-full" onClick={() => setPickerOpen(true)}>
                {t("changeQuote")}
              </Button>
            </div>

            <div>
              <Label className="mb-2 block">{t("design")}</Label>
              <div className="flex flex-wrap gap-2">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={tpl.id === template?.id}
                    className={chip(tpl.id === template?.id)}
                    onClick={() => {
                      setTplId(tpl.id);
                      setCustom({});
                    }}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="mb-2 block">{t("background")}</Label>
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  aria-pressed={bgPhoto === ""}
                  onClick={() => setBgPhoto("")}
                  className={`flex size-16 shrink-0 items-center justify-center rounded-lg border-2 p-1 text-center text-[0.65rem] leading-tight ${bgPhoto === "" ? "border-primary" : "border-border"}`}
                >
                  {t("templateBackground")}
                </button>
                {photos.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={bgPhoto === p.url}
                    aria-label={pick(p.caption_en, p.caption_hi) || t("background")}
                    onClick={() => setBgPhoto(p.url)}
                    className={`size-16 shrink-0 overflow-hidden rounded-lg border-2 ${bgPhoto === p.url ? "border-primary" : "border-transparent"}`}
                  >
                    <img src={p.url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="mb-2 block">{t("shape")}</Label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(POSTER_ASPECTS) as PosterAspect[]).map((a) => (
                  <button key={a} type="button" aria-pressed={aspect === a} className={chip(aspect === a)} onClick={() => setAspect(a)}>
                    {POSTER_ASPECTS[a].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="poster-font" className="mb-2 block">{t("font")}</Label>
                <Select value={config.fontFamily} onValueChange={(v) => set({ fontFamily: v })}>
                  <SelectTrigger id="poster-font"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {POSTER_FONTS.map((f) => (
                      <SelectItem key={f} value={f}>{f}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-2 block">{t("alignment")}</Label>
                <div className="flex gap-2">
                  {([["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight]] as const).map(([a, Icon]) => (
                    <Button key={a} type="button" size="icon" variant={config.align === a ? "default" : "outline"} aria-label={a} aria-pressed={config.align === a} onClick={() => set({ align: a })}>
                      <Icon />
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <Label htmlFor="poster-text-color" className="mb-2 block">{t("textColor")}</Label>
                <input id="poster-text-color" type="color" value={config.textColor} onChange={(e) => set({ textColor: e.target.value })} className="h-10 w-full cursor-pointer rounded-md border border-input bg-card p-1" />
              </div>
              <div>
                <Label htmlFor="poster-accent-color" className="mb-2 block">{t("accentColor")}</Label>
                <input id="poster-accent-color" type="color" value={config.accentColor} onChange={(e) => set({ accentColor: e.target.value })} className="h-10 w-full cursor-pointer rounded-md border border-input bg-card p-1" />
              </div>
              <div>
                <Label className="mb-3 block">{t("position")}</Label>
                <Slider aria-label={t("position")} min={15} max={85} step={1} value={[config.posY]} onValueChange={(v) => set({ posY: v[0] ?? 50 })} />
              </div>
              <div>
                <Label className="mb-3 block">{t("textSize")}</Label>
                <Slider aria-label={t("textSize")} min={0.6} max={1.6} step={0.05} value={[config.fontScale]} onValueChange={(v) => set({ fontScale: v[0] ?? 1 })} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <Label htmlFor="poster-attr">{t("showName")}</Label>
              <Switch id="poster-attr" checked={config.showAttribution} onCheckedChange={(v) => set({ showAttribution: v })} />
            </div>
          </div>
        </div>
      </div>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-h-[85dvh] max-w-lg overflow-hidden p-0">
          <DialogHeader className="p-5 pb-0">
            <DialogTitle className="font-display text-2xl">{t("changeQuote")}</DialogTitle>
            <DialogDescription>{t("posterIntro")}</DialogDescription>
          </DialogHeader>
          <div className="relative px-5">
            <Search className="pointer-events-none absolute left-8 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t("searchQuotes")} aria-label={t("searchQuotes")} className="pl-9" />
          </div>
          <ul className="flex max-h-[55dvh] flex-col gap-2 overflow-y-auto p-5 pt-2">
            {(picker.data ?? []).map((q) => (
              <li key={q.id}>
                <button
                  type="button"
                  className="w-full rounded-lg border border-border bg-card p-3 text-left font-display text-lg leading-snug hover:border-primary"
                  onClick={() => {
                    setPickerOpen(false);
                    void navigate({ to: ".", search: { quote: q.id }, replace: true });
                  }}
                >
                  {pick(q.text_en, q.text_hi)}
                </button>
              </li>
            ))}
            {picker.data?.length === 0 ? <li className="p-4 text-center text-muted-foreground">{t("noQuotes")}</li> : null}
          </ul>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
