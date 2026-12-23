import { createFileRoute } from "@tanstack/react-router";

// Serves the app's uploaded pictures (gallery, logo, icons). These are public content:
// anyone may view them, so no caller check is needed. Only images live in this bucket.
export const Route = createFileRoute("/api/public/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[a-z0-9-]+\/[a-z0-9-]+\.[a-z0-9]+$/i.test(path)) {
          return new Response("Not found", { status: 404 });
        }
        const base = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!base || !key) return new Response("Storage unavailable", { status: 503 });
        const res = await fetch(`${base}/storage/v1/object/media/${path}`, { headers: { apikey: key } });
        const type = res.headers.get("content-type") ?? "";
        if (!res.ok || !res.body || !type.startsWith("image/")) {
          return new Response("Not found", { status: 404 });
        }
        return new Response(res.body, {
          headers: {
            "content-type": type,
            "cache-control": "public, max-age=31536000, immutable",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
