import { createFileRoute } from "@tanstack/react-router";

// Plays the app's uploaded videos. Video storage is private, so this route hands the player
// a short-lived link straight to the file; storage then serves it with seeking support.
// File names are long random ids that only appear once a video is published.
export const Route = createFileRoute("/api/public/video/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^uploads\/[a-z0-9-]+\.(mp4|webm)$/i.test(path)) {
          return new Response("Not found", { status: 404 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("videos").createSignedUrl(path, 6 * 3600);
        if (error || !data) return new Response("Not found", { status: 404 });
        // The link is built for the server's own address; visitors need the public one.
        const signed = new URL(data.signedUrl);
        const base = String(import.meta.env["VITE_SUPABASE_URL"]).replace(/\/+$/, "");
        return new Response(null, {
          status: 302,
          headers: { location: `${base}${signed.pathname}${signed.search}`, "cache-control": "private, max-age=3600" },
        });
      },
    },
  },
});
