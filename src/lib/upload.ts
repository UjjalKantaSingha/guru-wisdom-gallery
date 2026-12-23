import { supabase } from "@/integrations/supabase/client";

const BUCKET = "media";
const PREFIX = "/api/public/media/";

export interface Uploaded {
  url: string;
  path: string;
}

/** Uploads an image to storage and returns the address the app shows it from. */
export async function uploadImage(file: Blob, folder: string, ext?: string): Promise<Uploaded> {
  const fromName = file instanceof File ? file.name.split(".").pop() : undefined;
  const extension = (ext ?? fromName ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type || "image/jpeg", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return { url: `${PREFIX}${path}`, path };
}

/** Removes an uploaded image. Files the app shipped with (not under storage) are skipped. */
export async function removeImage(url: string): Promise<void> {
  if (!url.startsWith(PREFIX)) return;
  await supabase.storage.from(BUCKET).remove([url.slice(PREFIX.length)]);
}

/** Resizes an image to a square PNG (centre-cropped), for app icons and favicons. */
export async function squarePng(file: Blob, size: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not process the image");
  const side = Math.min(bitmap.width, bitmap.height);
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the image"))), "image/png"),
  );
}
