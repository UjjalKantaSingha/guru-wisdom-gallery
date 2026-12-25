/** Video formats that may be uploaded. */
export const VIDEO_ACCEPT = "video/mp4,video/webm,.mp4,.webm";
export const VIDEO_MAX_BYTES = 500 * 1024 * 1024;

function extension(name: string): string {
  return name.includes(".") ? (name.split(".").pop() ?? "").toLowerCase() : "";
}

/** "mp4" or "webm" for a file that may be uploaded, else null. */
export function videoFormat(file: { type: string; name: string }): "mp4" | "webm" | null {
  const type = file.type.toLowerCase();
  if (type === "video/mp4") return "mp4";
  if (type === "video/webm") return "webm";
  if (type) return null;
  // Some phones report no type at all; then the file name decides.
  const ext = extension(file.name);
  return ext === "mp4" || ext === "webm" ? ext : null;
}

/** Why a chosen file cannot be used as a video, or null when it is fine. */
export function videoFileProblem(file: { type: string; name: string; size: number }): string | null {
  if (!videoFormat(file)) return "Please choose an MP4 or WebM video.";
  if (file.size > VIDEO_MAX_BYTES) return "This video is larger than 500 MB. Please choose a smaller one.";
  return null;
}

/** A readable title from a file name: "guru-purnima_2026.mp4" → "guru purnima 2026". */
export function titleFromFile(name: string): string {
  return name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim() || "Untitled video";
}
