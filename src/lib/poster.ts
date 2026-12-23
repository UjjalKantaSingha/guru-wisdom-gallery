// Quote poster drawing. One function paints a template onto a canvas; the public
// creator and the admin template editor both use it.
export const POSTER_FONTS = [
  "Cormorant Garamond",
  "Playfair Display",
  "Marcellus",
  "Cinzel",
  "Tiro Devanagari Hindi",
  "Mukta",
  "Poppins",
] as const;

export const POSTER_ASPECTS = {
  square: { label: "Square", w: 2160, h: 2160 },
  portrait: { label: "Portrait", w: 2160, h: 2700 },
  story: { label: "Story", w: 2160, h: 3840 },
} as const;
export type PosterAspect = keyof typeof POSTER_ASPECTS;

export interface PosterConfig {
  bgType: "gradient" | "image";
  bgFrom: string;
  bgTo: string;
  bgImage: string;
  overlay: string;
  overlayOpacity: number;
  fontFamily: string;
  textColor: string;
  accentColor: string;
  align: "left" | "center" | "right";
  posY: number;
  fontScale: number;
  showAttribution: boolean;
  attributionStyle: "dash" | "caps" | "script";
  frame: "none" | "border" | "double";
}

export const DEFAULT_POSTER: PosterConfig = {
  bgType: "gradient",
  bgFrom: "#f59e0b",
  bgTo: "#c2410c",
  bgImage: "",
  overlay: "#3b1203",
  overlayOpacity: 0.35,
  fontFamily: "Cormorant Garamond",
  textColor: "#fff8eb",
  accentColor: "#fde68a",
  align: "center",
  posY: 50,
  fontScale: 1,
  showAttribution: true,
  attributionStyle: "dash",
  frame: "double",
};

const HEX = /^#[0-9a-fA-F]{6}$/;

export function normalizePoster(raw: unknown): PosterConfig {
  const r = raw !== null && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const d = DEFAULT_POSTER;
  const str = (k: keyof PosterConfig) => (typeof r[k] === "string" ? (r[k] as string) : String(d[k]));
  const hex = (k: keyof PosterConfig) => (HEX.test(str(k)) ? str(k) : String(d[k]));
  const num = (k: keyof PosterConfig, min: number, max: number) => {
    const v = typeof r[k] === "number" ? (r[k] as number) : Number(d[k]);
    return Math.min(max, Math.max(min, v));
  };
  const align = str("align");
  const attr = str("attributionStyle");
  const frame = str("frame");
  const font = str("fontFamily");
  return {
    bgType: r["bgType"] === "image" ? "image" : "gradient",
    bgFrom: hex("bgFrom"),
    bgTo: hex("bgTo"),
    bgImage: str("bgImage"),
    overlay: hex("overlay"),
    overlayOpacity: num("overlayOpacity", 0, 0.9),
    fontFamily: (POSTER_FONTS as readonly string[]).includes(font) ? font : d.fontFamily,
    textColor: hex("textColor"),
    accentColor: hex("accentColor"),
    align: align === "left" || align === "right" ? align : "center",
    posY: num("posY", 15, 85),
    fontScale: num("fontScale", 0.6, 1.6),
    showAttribution: r["showAttribution"] !== false,
    attributionStyle: attr === "caps" || attr === "script" ? attr : "dash",
    frame: frame === "none" || frame === "border" ? frame : "double",
  };
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the background image"));
    img.src = url;
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const para of text.split(/\n+/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

export interface PosterInput {
  config: PosterConfig;
  text: string;
  attribution: string;
  footer: string;
  width: number;
  height: number;
  image: HTMLImageElement | null;
}

export function drawPoster(canvas: HTMLCanvasElement, input: PosterInput): void {
  const { config: c, width: w, height: h, image } = input;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (image) {
    const scale = Math.max(w / image.width, h / image.height);
    const iw = image.width * scale;
    const ih = image.height * scale;
    ctx.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih);
  } else {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, c.bgFrom);
    g.addColorStop(1, c.bgTo);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  if (c.overlayOpacity > 0) {
    ctx.globalAlpha = c.overlayOpacity;
    ctx.fillStyle = c.overlay;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  const m = w * 0.045;
  if (c.frame !== "none") {
    ctx.strokeStyle = c.accentColor;
    ctx.lineWidth = w * 0.004;
    ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
    if (c.frame === "double") {
      const m2 = m + w * 0.014;
      ctx.lineWidth = w * 0.0015;
      ctx.strokeRect(m2, m2, w - 2 * m2, h - 2 * m2);
    }
  }

  const pad = w * 0.12;
  const maxW = w - 2 * pad;
  const family = `"${c.fontFamily}", "Tiro Devanagari Hindi", serif`;
  const text = input.text.trim();
  let size = w * 0.06 * c.fontScale;
  let lines: string[] = [];
  let lh = size * 1.35;
  for (let i = 0; i < 24; i++) {
    ctx.font = `600 ${size}px ${family}`;
    lines = wrap(ctx, text, maxW);
    lh = size * 1.35;
    if (lines.length * lh <= h * 0.56 || size <= w * 0.028) break;
    size *= 0.93;
  }

  const markSize = size * 2.4;
  const attrSize = Math.max(size * 0.5, w * 0.026);
  const showAttr = c.showAttribution && input.attribution.trim() !== "";
  const attrBlock = showAttr ? attrSize * 2.6 : 0;
  const blockH = markSize * 0.55 + lines.length * lh + attrBlock;
  const top = Math.min(Math.max((h * c.posY) / 100 - blockH / 2, m * 2.2), h - m * 3.4 - blockH);
  const x = c.align === "left" ? pad : c.align === "right" ? w - pad : w / 2;
  ctx.textAlign = c.align;
  ctx.textBaseline = "top";

  ctx.fillStyle = c.accentColor;
  ctx.font = `700 ${markSize}px "Cormorant Garamond", serif`;
  ctx.fillText("\u201C", x, top - markSize * 0.12);

  ctx.fillStyle = c.textColor;
  ctx.font = `600 ${size}px ${family}`;
  let y = top + markSize * 0.55;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lh;
  }

  if (showAttr) {
    const name = input.attribution.trim();
    y += attrSize * 0.9;
    ctx.fillStyle = c.accentColor;
    if (c.attributionStyle === "caps") {
      const lineW = w * 0.08;
      const lx = c.align === "left" ? x : c.align === "right" ? x - lineW : x - lineW / 2;
      ctx.fillRect(lx, y - attrSize * 0.45, lineW, Math.max(2, w * 0.0018));
      ctx.font = `600 ${attrSize * 0.82}px ${family}`;
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${attrSize * 0.16}px`;
      ctx.fillText(name.toUpperCase(), x, y);
      (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px";
    } else if (c.attributionStyle === "script") {
      ctx.font = `italic 500 ${attrSize * 1.1}px "Cormorant Garamond", "Tiro Devanagari Hindi", serif`;
      ctx.fillText(name, x, y);
    } else {
      ctx.font = `500 ${attrSize}px ${family}`;
      ctx.fillText(`\u2014 ${name}`, x, y);
    }
  }

  if (input.footer.trim()) {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = c.accentColor;
    ctx.textAlign = "center";
    ctx.font = `500 ${w * 0.02}px ${family}`;
    ctx.fillText(input.footer.trim(), w / 2, h - m * 2.1);
    ctx.globalAlpha = 1;
  }
}
