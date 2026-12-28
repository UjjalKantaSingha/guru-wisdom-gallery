// Publishing rules shared by photo quotes, videos and the calendar. All times the
// administrator enters are India Standard Time (UTC+5:30, no daylight saving).
const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 330 * 60_000;

export type PublishStatus = "draft" | "scheduled" | "published";

/** No time set = draft; a time still ahead = scheduled; a time that has passed = published. */
export function publishStatus(publishAt: string | null | undefined, now: Date = new Date()): PublishStatus {
  if (!publishAt) return "draft";
  return Date.parse(publishAt) <= now.getTime() ? "published" : "scheduled";
}

/** An India-time date ("2027-01-05") and time ("06:30") as the exact moment to store. */
export function istToIso(date: string, time: string): string | null {
  const ms = Date.parse(`${date}T${time || "00:00"}:00+05:30`);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
}

/** A stored moment as India-time date and time, for date and time inputs. */
export function isoToIst(iso: string): { date: string; time: string } {
  const s = new Date(Date.parse(iso) + IST_OFFSET_MS).toISOString();
  return { date: s.slice(0, 10), time: s.slice(11, 16) };
}

/** "5 Jan 2027, 6:30 am" in India time. */
export function formatIst(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function addDays(date: string, n: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
}

/** The next `count` dates from `start` that are not already taken: one item per day. */
export function freeDates(start: string, count: number, taken: ReadonlySet<string>): string[] {
  const out: string[] = [];
  if (Number.isNaN(Date.parse(`${start}T00:00:00Z`))) return out;
  for (let d = start; out.length < count; d = addDays(d, 1)) {
    if (!taken.has(d)) out.push(d);
  }
  return out;
}

export type PublishMode = "draft" | "now" | "schedule";
export interface PublishChoice {
  mode: PublishMode;
  date: string;
  time: string;
}
export const DEFAULT_PUBLISH_TIME = "06:00";

/** The publishing choice that matches what is stored. */
export function choiceFrom(publishAt: string | null, fallbackDate: string, now: Date = new Date()): PublishChoice {
  if (!publishAt) return { mode: "draft", date: fallbackDate, time: DEFAULT_PUBLISH_TIME };
  const ist = isoToIst(publishAt);
  return { mode: publishStatus(publishAt, now) === "published" ? "now" : "schedule", ...ist };
}

/** The moment to store for a choice. Something already published keeps its original time. */
export function resolvePublishAt(choice: PublishChoice, current: string | null, now: Date = new Date()): string | null {
  if (choice.mode === "draft") return null;
  if (choice.mode === "now") return current && publishStatus(current, now) === "published" ? current : now.toISOString();
  const iso = istToIso(choice.date, choice.time);
  if (!iso) throw new Error("Please choose a publishing date and time.");
  return iso;
}

/**
 * Why a date cannot take a photo quote, or null when it is free. `photoDates` holds the dates
 * already used in the same language: each language has its own photo quote per date.
 */
export function dateProblem(date: string, photoDates: ReadonlySet<string>, textDates: ReadonlySet<string>): string | null {
  if (!date || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return "Please choose a date.";
  if (photoDates.has(date)) return "Another photo quote already uses this date in this language.";
  if (textDates.has(date)) return "A text quote is already scheduled for this date.";
  return null;
}
