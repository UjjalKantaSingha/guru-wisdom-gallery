import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/video/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^uploads\/[a-z0-9-]+\.(mp4|webm)$/i.test(path)) {
          return new Response("Not found", { status: 404 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const now = new Date().toISOString();

        const { data: video } = await supabaseAdmin
          .from("videos")
          .select("id, album_id")
          .eq("storage_path", path)
          .not("publish_at", "is", null)
          .lte("publish_at", now)
          .maybeSingle();

        if (!video) return new Response("Not found", { status: 404 });

          if (video.album_id) {
            const { data: album } = await supabaseAdmin
              .from("albums")
              .select("is_public")
              .eq("id", video.album_id)
              .maybeSingle();

            if (album?.is_public !== true) {
              return new Response("Not found", { status: 404 });
            }
          }

        const { data, error } = await supabaseAdmin.storage
          .from("videos")
          .createSignedUrl(path, 5 * 60);

        if (error || !data) return new Response("Not found", { status: 404 });

        const signed = new URL(data.signedUrl);
        const base = String(import.meta.env["VITE_SUPABASE_URL"]).replace(/\/+$/, "");

        return new Response(null, {
          status: 302,
          headers: {
            location: `${base}${signed.pathname}${signed.search}`,
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
