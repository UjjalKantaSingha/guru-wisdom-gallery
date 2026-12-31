import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        if (!/^[a-z0-9-]+\/[a-z0-9-]+\.[a-z0-9]+$/i.test(path)) {
          return new Response("Not found", { status: 404 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const now = new Date().toISOString();
        const folder = path.split("/")[0];

        let isPublic = false;

        if (folder === "gallery") {
          const { data } = await supabaseAdmin
            .from("photos")
            .select("id")
            .eq("storage_path", path)
            .maybeSingle();
          isPublic = !!data;
        } else if (folder === "posts") {
          const { data } = await supabaseAdmin
            .from("posts")
            .select("id")
            .eq("storage_path", path)
            .eq("status", "published")
            .not("published_at", "is", null)
            .lte("published_at", now)
            .maybeSingle();
          isPublic = !!data;
        } else if (folder === "photo-quotes") {
          const { data } = await supabaseAdmin
            .from("photo_quotes")
            .select("id")
            .eq("storage_path", path)
            .not("publish_at", "is", null)
            .lte("publish_at", now)
            .maybeSingle();
          isPublic = !!data;
        } else {
          const { data } = await supabaseAdmin
            .from("app_settings")
            .select("data")
            .limit(1)
            .maybeSingle();

          const containsPath = (value: unknown): boolean => {
            if (typeof value === "string") return value.includes(path);
            if (Array.isArray(value)) return value.some(containsPath);
            if (value && typeof value === "object") {
              return Object.values(value).some(containsPath);
            }
            return false;
          };

          isPublic = containsPath(data?.data);
        }

        if (!isPublic) return new Response("Not found", { status: 404 });

        const { data, error } = await supabaseAdmin.storage.from("media").download(path);
        if (error || !data || !data.type.startsWith("image/")) {
          return new Response("Not found", { status: 404 });
        }

        return new Response(data, {
          headers: {
            "content-type": data.type,
            "cache-control": "no-store",
            "x-content-type-options": "nosniff",
          },
        });
      },
    },
  },
});
