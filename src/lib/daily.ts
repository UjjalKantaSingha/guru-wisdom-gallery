// Daily quote rules. A date the administrator scheduled always wins; any other day
// rotates through the published quotes in the order they were added.
const DAY_MS = 86_400_000;

/** Today's date (YYYY-MM-DD) in Indian Standard Time, so the quote changes at midnight IST. */
export function istDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Which quote (0-based, oldest first) an unscheduled day shows. */
export function rotationIndex(date: string, count: number): number {
  if (count <= 0) return -1;
  const days = Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
  return ((days % count) + count) % count;
}

/** The quote id for a date: the scheduled one if it is still available, else the rotation. */
export function pickDailyQuoteId(
  date: string,
  schedule: Record<string, string>,
  publishedIdsOldestFirst: string[],
): string | null {
  const scheduled = schedule[date];
  if (scheduled && publishedIdsOldestFirst.includes(scheduled)) return scheduled;
  const idx = rotationIndex(date, publishedIdsOldestFirst.length);
  return idx < 0 ? null : (publishedIdsOldestFirst[idx] ?? null);
}

/**
 * Only one Daily Quote shows per day: a text quote the administrator scheduled for that
 * date, otherwise that date's published photo quote, otherwise the automatic rotation.
 */
export function dailyKind(textScheduled: boolean, hasPhoto: boolean): "text" | "photo" {
  return !textScheduled && hasPhoto ? "photo" : "text";
}
