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

const STORAGE_URL = `${String(import.meta.env["VITE_SUPABASE_URL"]).replace(/\/+$/, "")}/storage/v1`;
const API_KEY = String(import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]);
const VIDEO_BUCKET = "videos";
const VIDEO_PREFIX = "/api/public/video/";

async function accessToken(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Your sign-in has expired. Please sign in again.");
  return token;
}

function storageError(body: string, status: number): string {
  try {
    const parsed = JSON.parse(body) as { message?: unknown; error?: unknown };
    if (typeof parsed.message === "string") return parsed.message;
    if (typeof parsed.error === "string") return parsed.error;
  } catch {
    // not JSON
  }
  if (status === 413) return "This file is larger than storage allows.";
  return "The upload failed. Please try again.";
}

/** Uploads a picture exactly as chosen (no resizing or recompression), reporting progress from 0 to 1. */
export async function uploadWithProgress(file: File, folder: string, onProgress: (fraction: number) => void): Promise<Uploaded> {
  const token = await accessToken();
  const extension = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${extension}`;
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${STORAGE_URL}/object/${BUCKET}/${path}`);
    xhr.setRequestHeader("authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", API_KEY);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "max-age=31536000");
    xhr.setRequestHeader("content-type", file.type || "image/jpeg");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(storageError(xhr.responseText, xhr.status))));
    xhr.onerror = () => reject(new Error("The connection was lost. Please try again."));
    xhr.ontimeout = () => reject(new Error("The upload took too long. Please try again."));
    xhr.send(file);
  });
  return { url: `${PREFIX}${path}`, path };
}

/**
 * Uploads a video in small pieces, so a large file survives a weak connection: a piece
 * that fails is sent again by itself, and the upload continues from where it stopped.
 */
export async function uploadVideo(file: File, format: "mp4" | "webm", onProgress: (fraction: number) => void): Promise<Uploaded> {
  await accessToken();
  const { Upload } = await import("tus-js-client");
  const path = `uploads/${crypto.randomUUID()}.${format}`;
  await new Promise<void>((resolve, reject) => {
    const upload = new Upload(file, {
      endpoint: `${STORAGE_URL}/upload/resumable`,
      retryDelays: [0, 2000, 5000, 10000, 20000],
      headers: { apikey: API_KEY, "x-upsert": "false" },
      // A long upload can outlive the sign-in token, so every piece asks for the current one.
      onBeforeRequest: async (req) => {
        req.setHeader("authorization", `Bearer ${await accessToken()}`);
      },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      storeFingerprintForResuming: false,
      metadata: { bucketName: VIDEO_BUCKET, objectName: path, contentType: `video/${format}`, cacheControl: "31536000" },
      chunkSize: 6 * 1024 * 1024,
      onProgress: (sent, total) => onProgress(total > 0 ? sent / total : 0),
      onError: (e) => reject(new Error(e.message.includes("413") ? "This video is larger than storage allows." : "The upload was interrupted. Please try again.")),
      onSuccess: () => resolve(),
    });
    upload.start();
  });
  return { url: `${VIDEO_PREFIX}${path}`, path };
}

export async function removeVideo(url: string): Promise<void> {
  if (!url.startsWith(VIDEO_PREFIX)) return;
  await supabase.storage.from(VIDEO_BUCKET).remove([url.slice(VIDEO_PREFIX.length)]);
}
