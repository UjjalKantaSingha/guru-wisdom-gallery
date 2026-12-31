// App-wide settings the administrator edits in the dashboard. Stored as one JSON
// record; mergeSettings() fills anything missing from the defaults below.
export type Lang = "en" | "hi" | "bn";

export const SECTION_KEYS = [
  "daily",
  "featured",
  "latest",
  "gallery",
  "videos",
  "poster",
  "favorites",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  daily: "Quote of the Day",
  featured: "Featured teachings",
  latest: "Latest quotes",
  gallery: "Photo gallery preview",
  videos: "Videos and discourses",
  poster: "Poster creator banner",
  favorites: "Favorites shortcut",
};

export const DISPLAY_FONTS = [
  "Cormorant Garamond",
  "Playfair Display",
  "Marcellus",
  "Cinzel",
  "Tiro Devanagari Hindi",
] as const;
export const BODY_FONTS = ["Mukta", "Hind", "Poppins", "Noto Sans"] as const;
export const CARD_STYLES = ["soft", "bordered", "elevated"] as const;
export type CardStyle = (typeof CARD_STYLES)[number];

export interface Identity {
  appName: string;
  subtitle: string;
  subtitleHi: string;
  subtitleBn: string;
  guruName: string;
  guruNameHi: string;
  guruNameBn: string;
  guruTitle: string;
  guruTitleHi: string;
  guruTitleBn: string;
  introEn: string;
  introHi: string;
  introBn: string;
  biographyEn: string;
  biographyHi: string;
  biographyBn: string;
  logoUrl: string;
  iconUrl: string;
  icon192Url: string;
  faviconUrl: string;
  guruPhotoUrl: string;
  bannerUrl: string;
  backgroundUrl: string;
  splashImageUrl: string;
  splashBg: string;
  showSplash: boolean;
}

export interface Theme {
  presetId: string;
  primary: string;
  secondary: string;
  background: string;
  text: string;
  card: string;
  buttonText: string;
  displayFont: string;
  bodyFont: string;
  fontScale: number;
  cardStyle: CardStyle;
  radius: number;
  defaultMode: "light" | "dark";
}

export interface HomeSection {
  key: SectionKey;
  visible: boolean;
}

export interface Home {
  showBanner: boolean;
  latestCount: number;
  sections: HomeSection[];
  titles: Record<SectionKey, { en: string; hi: string; bn: string }>;
}

export interface General {
  defaultLanguage: Lang;
  allowPhotoDownload: boolean;
  footerEn: string;
  footerHi: string;
  footerBn: string;
}

export interface AppSettings {
  identity: Identity;
  theme: Theme;
  home: Home;
  general: General;
}

export interface ThemePreset {
  id: string;
  name: string;
  colors: Pick<Theme, "primary" | "secondary" | "background" | "text" | "card" | "buttonText">;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "saffron-dawn",
    name: "Saffron Dawn",
    colors: { primary: "#c2540a", secondary: "#d9a521", background: "#fff9ee", text: "#3d1f0a", card: "#ffffff", buttonText: "#ffffff" },
  },
  {
    id: "golden-temple",
    name: "Golden Temple",
    colors: { primary: "#8f6400", secondary: "#e0b43a", background: "#fffbf0", text: "#3a2a05", card: "#ffffff", buttonText: "#ffffff" },
  },
  {
    id: "lotus-rose",
    name: "Lotus Rose",
    colors: { primary: "#a8355a", secondary: "#e3a1b3", background: "#fff7f5", text: "#401523", card: "#ffffff", buttonText: "#ffffff" },
  },
  {
    id: "peacock-blue",
    name: "Peacock Blue",
    colors: { primary: "#0f6e7a", secondary: "#d4a017", background: "#f4faf9", text: "#0b2e33", card: "#ffffff", buttonText: "#ffffff" },
  },
  {
    id: "sandalwood",
    name: "Sandalwood",
    colors: { primary: "#855526", secondary: "#c9a36b", background: "#faf3e7", text: "#3b2614", card: "#fffdf8", buttonText: "#ffffff" },
  },
  {
    id: "tulsi-green",
    name: "Tulsi Green",
    colors: { primary: "#3f6b2a", secondary: "#c9a227", background: "#f8faf0", text: "#1f3312", card: "#ffffff", buttonText: "#ffffff" },
  },
];

const saffron = THEME_PRESETS[0]!.colors;

export const DEFAULT_THEME: Theme = {
  presetId: "saffron-dawn",
  ...saffron,
  displayFont: "Cormorant Garamond",
  bodyFont: "Mukta",
  fontScale: 100,
  cardStyle: "soft",
  radius: 14,
  defaultMode: "light",
};

export const DEFAULT_SETTINGS: AppSettings = {
  identity: {
    appName: "Divine Quotes",
    subtitle: "Daily wisdom and darshan",
    subtitleHi: "दैनिक ज्ञान और दर्शन",
    subtitleBn: "দৈনিক জ্ঞান ও দর্শন",
    guruName: "Your Guru's Name",
    guruNameHi: "आपके गुरु का नाम",
    guruNameBn: "আপনার গুরুর নাম",
    guruTitle: "Spiritual Master",
    guruTitleHi: "आध्यात्मिक गुरु",
    guruTitleBn: "আধ্যাত্মিক গুরু",
    introEn:
      "This is placeholder text. Add a short introduction to your Guru from the Admin Dashboard.",
    introHi: "यह उदाहरण पाठ है। कृपया एडमिन डैशबोर्ड से अपने गुरु का संक्षिप्त परिचय जोड़ें।",
    introBn: "এটি একটি নমুনা লেখা। অনুগ্রহ করে অ্যাডমিন ড্যাশবোর্ড থেকে আপনার গুরুর সংক্ষিপ্ত পরিচয় যোগ করুন।",
    biographyEn: "",
    biographyHi: "",
    biographyBn: "",
    logoUrl: "",
    iconUrl: "",
    icon192Url: "",
    faviconUrl: "",
    guruPhotoUrl: "",
    bannerUrl: "",
    backgroundUrl: "",
    splashImageUrl: "",
    splashBg: "#c2540a",
    showSplash: true,
  },
  theme: DEFAULT_THEME,
  home: {
    showBanner: true,
    latestCount: 6,
    sections: SECTION_KEYS.map((key) => ({ key, visible: true })),
    titles: {
  daily: { en: "Quote of the Day", hi: "आज का सुविचार", bn: "আজকের বাণী" },
  featured: { en: "Featured Teachings", hi: "विशेष उपदेश", bn: "বিশেষ শিক্ষা" },
  latest: { en: "Latest Quotes", hi: "नवीनतम उद्धरण", bn: "সাম্প্রতিক বাণী" },
  gallery: { en: "Photo Gallery", hi: "चित्र दर्शन", bn: "ছবির গ্যালারি" },
  videos: { en: "Videos & Discourses", hi: "वीडियो और प्रवचन", bn: "ভিডিও ও প্রবচন" },
  poster: { en: "Create a Quote Poster", hi: "सुविचार पोस्टर बनाएँ", bn: "বাণীর পোস্টার তৈরি করুন" },
  favorites: { en: "Your Favorites", hi: "आपके पसंदीदा", bn: "আপনার পছন্দের বাণী" },
},
  },
  general: {
    defaultLanguage: "en",
    allowPhotoDownload: true,
    footerEn: "Made with devotion",
    footerHi: "श्रद्धा के साथ निर्मित",
    footerBn: "ভক্তি সহকারে নির্মিত",
  },
};

function obj(v: unknown): Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

// Copies saved values over the defaults, keeping only keys of the expected primitive type.
function mergeGroup<T extends object>(def: T, raw: unknown): T {
  const r = obj(raw);
  const out: Record<string, unknown> = { ...(def as Record<string, unknown>) };
  for (const [k, dv] of Object.entries(def)) {
    const rv = r[k];
    if (rv !== undefined && typeof dv !== "object" && typeof rv === typeof dv) out[k] = rv;
  }
  return out as unknown as T;
}

const HEX = /^#[0-9a-fA-F]{6}$/;
export function safeHex(v: string, fallback: string): string {
  return HEX.test(v) ? v : fallback;
}

function clamp(n: number, min: number, max: number): number {
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

function isSectionKey(v: unknown): v is SectionKey {
  return typeof v === "string" && (SECTION_KEYS as readonly string[]).includes(v);
}

export function mergeSettings(raw: unknown): AppSettings {
  const r = obj(raw);
  const d = DEFAULT_SETTINGS;
  const theme = mergeGroup(d.theme, r["theme"]);
  theme.primary = safeHex(theme.primary, d.theme.primary);
  theme.secondary = safeHex(theme.secondary, d.theme.secondary);
  theme.background = safeHex(theme.background, d.theme.background);
  theme.text = safeHex(theme.text, d.theme.text);
  theme.card = safeHex(theme.card, d.theme.card);
  theme.buttonText = safeHex(theme.buttonText, d.theme.buttonText);
  if (!(DISPLAY_FONTS as readonly string[]).includes(theme.displayFont)) theme.displayFont = d.theme.displayFont;
  if (!(BODY_FONTS as readonly string[]).includes(theme.bodyFont)) theme.bodyFont = d.theme.bodyFont;
  if (!(CARD_STYLES as readonly string[]).includes(theme.cardStyle)) theme.cardStyle = d.theme.cardStyle;
  if (theme.defaultMode !== "dark") theme.defaultMode = "light";
  theme.fontScale = clamp(theme.fontScale, 85, 125);
  theme.radius = clamp(theme.radius, 0, 28);

  const identity = mergeGroup(d.identity, r["identity"]);
  identity.splashBg = safeHex(identity.splashBg, d.identity.splashBg);

  const rawHome = obj(r["home"]);
  const home = mergeGroup(d.home, rawHome);
  home.latestCount = clamp(Math.round(home.latestCount), 1, 24);
  const seen = new Set<SectionKey>();
  const sections: HomeSection[] = [];
  const rawSections = Array.isArray(rawHome["sections"]) ? (rawHome["sections"] as unknown[]) : [];
  for (const item of rawSections) {
    const it = obj(item);
    const key = it["key"];
    if (isSectionKey(key) && !seen.has(key)) {
      seen.add(key);
      sections.push({ key, visible: it["visible"] !== false });
    }
  }
  for (const key of SECTION_KEYS) if (!seen.has(key)) sections.push({ key, visible: true });
  const rawTitles = obj(rawHome["titles"]);
  const titles = { ...d.home.titles };
  for (const key of SECTION_KEYS) {
    const t = obj(rawTitles[key]);
    titles[key] = {
      en: typeof t["en"] === "string" ? t["en"] : d.home.titles[key].en,
  hi: typeof t["hi"] === "string" ? t["hi"] : d.home.titles[key].hi,
  bn: typeof t["bn"] === "string" ? t["bn"] : d.home.titles[key].bn,
};
  }

  const general = mergeGroup(d.general, r["general"]);
  if (!["en", "hi", "bn"].includes(general.defaultLanguage)) {
  general.defaultLanguage = "en";
}

  return { identity, theme, home: { ...home, sections, titles }, general };
}

const CARD_VARS: Record<CardStyle, { border: string; shadow: string }> = {
  soft: {
    border: "1px",
    shadow: "0 10px 30px -14px color-mix(in oklab, var(--brand-primary) 35%, transparent)",
  },
  bordered: { border: "2px", shadow: "none" },
  elevated: {
    border: "0px",
    shadow: "0 20px 44px -18px color-mix(in oklab, var(--brand-text) 40%, transparent)",
  },
};

/** Variables that apply in both light and dark mode. */
export function commonThemeVars(theme: Theme): Record<string, string> {
  const card = CARD_VARS[theme.cardStyle];
  return {
    "--brand-primary": theme.primary,
    "--brand-secondary": theme.secondary,
    "--brand-on-primary": theme.buttonText,
    "--app-font-display": `"${theme.displayFont}", "Tiro Devanagari Hindi", serif`,
    "--app-font-body": `"${theme.bodyFont}", "Mukta", sans-serif`,
    "--app-font-scale": String(theme.fontScale / 100),
    "--radius": `${theme.radius / 16}rem`,
    "--card-border-w": card.border,
    "--card-shadow": card.shadow,
  };
}

/** Variables that apply in light mode only; dark mode keeps its own dark surfaces. */
export function lightThemeVars(theme: Theme): Record<string, string> {
  return {
    "--brand-bg": theme.background,
    "--brand-text": theme.text,
    "--brand-card": theme.card,
  };
}

function block(selector: string, vars: Record<string, string>): string {
  return `${selector}{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(";")}}`;
}

export function themeCss(theme: Theme): string {
  return block(":root", commonThemeVars(theme)) + block(":root:not(.dark)", lightThemeVars(theme));
}
