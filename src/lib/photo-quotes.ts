import type { Lang } from "./settings";

/** The languages a photo quote can be in. Each picture belongs to exactly one. */
export const PHOTO_QUOTE_LANGS = ["en", "hi", "bn"] as const satisfies readonly Lang[];
export const PHOTO_QUOTE_LANG_NAMES: Record<Lang, string> = { en: "English", hi: "Hindi", bn: "Bengali" };

/** The picture in the visitor's language, or null: another language never takes its place. */
export function photoQuoteIn<T extends { language: string }>(rows: readonly T[], lang: Lang): T | null {
  return rows.find((r) => r.language === lang) ?? null;
}

/** Dates already used by photo quotes in one language. */
export function photoQuoteDates(rows: readonly { id: string; language: string; quote_date: string }[], lang: Lang, exceptId?: string): Set<string> {
  return new Set(rows.filter((r) => r.language === lang && r.id !== exceptId).map((r) => r.quote_date));
}

/** Picture formats a photo quote may be uploaded in. */
export const PHOTO_QUOTE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PHOTO_QUOTE_ACCEPT = "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
export const PHOTO_QUOTE_MAX_BYTES = 15 * 1024 * 1024;

const EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

/** Why a chosen file cannot be used as a photo quote, or null when it is fine. */
export function photoQuoteFileProblem(file: { type: string; name: string; size: number }): string | null {
  const ext = file.name.includes(".") ? (file.name.split(".").pop() ?? "").toLowerCase() : "";
  const typeOk = (PHOTO_QUOTE_TYPES as readonly string[]).includes(file.type.toLowerCase());
  // Some phones report no type at all; then the file name decides.
  const allowed = file.type ? typeOk : EXTENSIONS.includes(ext);
  if (!allowed) return "Please choose a JPG, JPEG, PNG or WEBP image.";
  if (file.size > PHOTO_QUOTE_MAX_BYTES) return "This image is larger than 15 MB. Please choose a smaller one.";
  return null;
}

/** "2026-12-24" → "24 Dec 2026" (or the Hindi or Bengali form). */
export function formatQuoteDate(date: string, lang: Lang): string {
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) return date;
  return new Intl.DateTimeFormat({ en: "en-GB", hi: "hi-IN", bn: "bn-IN" }[lang], {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(ms);
}
