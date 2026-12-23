/** Extracts the video id from the common YouTube link formats. */
export function youtubeId(url: string): string | null {
  const u = url.trim();
  const m =
    /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([A-Za-z0-9_-]{11})/.exec(u);
  if (m?.[1]) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(u) ? u : null;
}

export function youtubeThumb(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
