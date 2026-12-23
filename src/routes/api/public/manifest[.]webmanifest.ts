import { createFileRoute } from "@tanstack/react-router";

import { mergeSettings } from "@/lib/settings";

// The install manifest (app name, icon, colors) built from the administrator's saved
// settings, so the home-screen icon follows the dashboard. Returns public branding only.
export const Route = createFileRoute("/api/public/manifest.webmanifest")({
  server: {
    handlers: {
      GET: async () => {
        const base = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        let raw: unknown = {};
        if (base && key) {
          try {
            const res = await fetch(`${base}/rest/v1/app_settings?id=eq.1&select=data`, {
              headers: { apikey: key },
            });
            if (res.ok) {
              const rows = (await res.json()) as Array<{ data?: unknown }>;
              raw = rows[0]?.data ?? {};
            }
          } catch (e) {
            console.error("manifest: could not read settings", e);
          }
        }
        const { identity, theme } = mergeSettings(raw);
        const icon512 = identity.iconUrl || "/icon-512.png";
        const icon192 = identity.icon192Url || "/icon-192.png";
        const manifest = {
          id: "/",
          name: identity.appName,
          short_name: identity.appName.slice(0, 12),
          description: identity.subtitle,
          start_url: "/",
          scope: "/",
          display: "standalone",
          orientation: "portrait",
          background_color: identity.splashBg,
          theme_color: theme.primary,
          icons: [
            { src: icon192, sizes: "192x192", type: "image/png", purpose: "any" },
            { src: icon512, sizes: "512x512", type: "image/png", purpose: "any" },
            { src: icon512, sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        };
        return new Response(JSON.stringify(manifest), {
          headers: {
            "content-type": "application/manifest+json; charset=utf-8",
            "cache-control": "public, max-age=0, must-revalidate",
          },
        });
      },
    },
  },
});
