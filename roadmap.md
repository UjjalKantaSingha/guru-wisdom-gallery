# Roadmap
Done: database + storage + roles (first sign-up = admin), design system, images, public pages
(home, quotes, gallery, videos, poster creator, favorites, sign-in), install manifest + icons,
admin: overview, quotes, categories, daily schedule, videos.

Open (paused at the user's request, nothing blocks them):
- [ ] Admin: Gallery page (albums, upload/replace/delete photos, captions) — use src/lib/upload.ts + ImageField
- [ ] Admin: Poster designs page (edit poster_templates.config with PosterCanvas live preview)
- [ ] Admin: Branding & theme page (identity, images, icons via squarePng, theme presets, homepage
      sections reorder/show-hide, live preview in a .theme-scope box, Save / Reset / Restore default)
      — saves app_settings.data; re-add the three nav links in _authenticated/admin.tsx and the
      overview links in admin.index.tsx
- [ ] Verify everything in the browser (nothing has been browser-tested yet)
