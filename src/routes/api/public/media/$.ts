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
        // Storage itself is private; this route is the only way pictures leave it.
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("media").download(path);
        if (error || !data || !data.type.startsWith("image/")) {
          return new Response("Not found", { status: 404 });
        }
        const type = data.type;
        return new Response(data, {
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
