/** Per-page head tags. The app name comes from the administrator's settings. */
export function pageHead(appName: string | undefined, page: string, description: string) {
  const name = appName || "Divine Quotes";
  const title = page ? `${page} · ${name}` : name;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
