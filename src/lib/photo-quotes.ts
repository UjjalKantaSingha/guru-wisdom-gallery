import type { Lang } from "./settings";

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

/** "2026-12-24" → "24 Dec 2026" (or the Hindi form). */
export function formatQuoteDate(date: string, lang: Lang): string {
  const ms = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(ms)) return date;
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(ms);
}
