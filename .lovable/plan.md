# Master plan: Guru Wisdom Gallery

Planning only. Nothing is changed, migrated, uploaded or published until you approve.

## Checked today

- **Records:** 5 photo quotes (1–5 Jan 2027, 4:00 am IST), 7 categories, 1 album, 4 gallery photos, 4 poster templates, your app details and profile photo. Text quotes, scheduled text quotes, videos and favorites: 0 records.
- **Stored files:** 7 pictures (about 12 MB) in the private `media` store (15 MB per file, images only); `videos` store empty (500 MB per file, MP4/WebM).
- **Build:** 5 errors on the Quotes and Poster pages from the unfinished Bengali work.
- **Pages:** Videos, Poster Creator and admin Videos exist but are not linked in any menu. No admin poster-management page exists.
- **Publishing:** already decided by the stored date and time inside the database, so it works with nobody signed in.

## Stays unchanged

Gallery and albums, Videos page, Poster Creator and the 4 templates, Google sign-in, administrator account and roles, sharing, downloading, app details, profile photo, categories, all existing tables, columns, records, ids, URLs, stored files and security rules. No table or column is dropped or renamed; no record deleted.

## What changes

1. **Fix the 5 build errors.**
2. **Three languages everywhere** (English / हिन्दी / বাংলা): one selector in the visitor app, the same in the Admin Dashboard; every label, button, message and form. Content is never translated or borrowed from another language; an empty language shows "No content available yet". Bengali fields added for categories, albums, captions, videos, app details, section titles, footer (existing English and Hindi untouched).
3. **Posts replaces Text Quotes** (one admin section, one visitor feed):
   - Create Post → type (Text / Photo / Video) → language → Draft, Publish now, or Schedule (IST).
   - Photo posts: many photos per post, caption each, add, remove or replace single photos later.
   - Video posts: resumable upload with progress, pause-safe retry, description, replace video, plays inside the feed with full-screen.
   - Admin list: filters for type, language, Draft / Scheduled / Published, search, date range; edit, reschedule, delete.
   - Visitor feed in the selected language, single-post page with its own link, share (device share sheet, WhatsApp, copy link).
4. **Likes, comments, replies:** signed-in users (Google or email) like/unlike, comment and reply one level deep; totals shown to everyone. One like per user per post, enforced by the database. Editing a post keeps its likes and comments. Administrators can hide or delete any comment; users can delete their own.
5. **Photo Quotes stay separate:** language selector on upload, one per date per language, three languages allowed on one date, each edited, replaced, rescheduled or deleted on its own; visitors see only their language.
6. **Daily Quote per language:** today's text post that you marked "Daily Quote" for that date → else today's Photo Quote → else rotation among published text posts you marked "Guru quote" in that language. Ordinary posts never appear as the Daily Quote.
7. **Calendar:** the existing Schedule screen shows posts and Photo Quotes together with type, language and status filters; all three language versions visible on one date.
8. **Biography:** new visitor page and admin screen; three independent texts, each with Save draft, Preview and Publish; visitors see only the published text of their language.
9. **Navigation:** phone bottom bar = Home, Posts, Photo Quotes, Gallery, **More** (Videos, Posters, Favorites, Biography); desktop top menu shows all eight. Admin menu: Overview, Posts, Photo Quotes, Biography, Gallery, Videos, Categories, Schedule, App details. Existing pages are linked, not duplicated; the old /quotes address forwards to Posts. No admin poster page is invented.
10. **Favorites** becomes saved posts (same page and heart button). **Poster Creator** picks from your "Guru quote" text posts in the selected language.

## Database changes (all additive)

```text
NEW posts            type, language, body, status via publish_at (null = draft),
                     is_guru_quote, daily_quote_date, like/comment totals
                     unique (daily_quote_date, language)
NEW post_media       post_id, kind photo|video, storage path, caption, order, size
NEW post_likes       (post_id, user_id) primary key  -> no duplicate likes
NEW post_comments    post_id, user_id, author name, parent comment, body, hidden
NEW saved_posts      (user_id, post_id)
NEW biography        (language, draft|published) -> text; visitors read published only
photo_quotes         + language (default English)  -> your 5 rows become English
                     unique (date) replaced by unique (date, language)
categories, albums, photos, videos   + Bengali text columns
quotes, daily_quotes, favorites      kept as they are (empty), marked as retired
New store `posts` (private): photos to 100 MB, videos to 5 GB
```

- **Security:** only administrators can insert, update or delete posts, media, biography and files (database rules plus storage rules). Visitors read published posts only. Signed-in users can add or remove only their own like, comment or saved post. Existing rules are not altered.
- **Photo Quote key change:** the new (date, language) key is created first and the old (date) key removed in the same step; no row is rewritten; if it fails, nothing changes. I compare the five rows field by field before and after.
- **Rollback, honestly:** undoing is harmless only before new content exists. Once two languages share a date, the old one-per-date key cannot return, and dropping new tables would delete posts, likes and comments. So problems are fixed with a further forward change, never by deleting data.
- **Deleting a post** removes its likes, comments and files after a clear warning. "Move to draft" hides a post and keeps everything.

## Storage, limits and costs (verified)

| Request | Result |
|---|---|
| Photo 100 MB | Supported after raising the limit. Feed shows a smaller display copy made on your device at upload; the original is stored untouched for full view and download. |
| Video 5 GB | Supported: 5 GB is the platform's maximum single file; the project limit must be raised from the 2 GB default to 5 GB. Uploads are resumable in 6 MB pieces (already tested here on a small file). |
| Video 5 hours | No duration limit exists in storage; a 5-hour video must fit in 5 GB (about 2.2 Mbps, roughly 720p). |
| Adaptive streaming / conversion | Not documented for this storage, so not planned. Videos play as uploaded with seeking; MP4 (H.264/AAC) plays everywhere, WebM not on older iPhones. A separate video service would be a paid add-on and is not included. |
| Counts | No fixed limits; capacity is what your plan's usage allows. Storage is not unlimited. |

- **Costs:** stored files and data transfer are charged in credits by usage; Lovable's documentation gives no per-GB rate, so I cannot give an honest figure. Your workspace includes a 20-credit monthly Cloud allowance. Actual use is visible under **More → Usage**. Expect cost to grow with video: each viewer of a 5 GB video transfers up to 5 GB. I recommend uploading one test video and reading the Usage page before adding many.
- **Risk to know:** raising the limit to 5 GB applies only to administrators, since nobody else may upload.
- Large-file tests will be done only with files you provide; I will not generate media.

## Backup (you do this first; I wait)

1. More → Database → Manage → Backups: confirm a recent daily backup. Do not press Restore; the 25 December backup is never restored.
2. More → Database → Manage → Settings → Export data → Database → Export: contains structure, records and accounts. Download and keep it.
3. More → Storage: download the `media` files (profile photo, five photo quote pictures). Backups and exports do not include stored files.
4. Tell me it is done.

## Build order after approval

Build fix → database change → Posts → likes/comments → Photo Quote languages → Daily Quote → Biography → three-language wording → navigation → tests → report. No publishing.

## Testing

- Automatic tests: language isolation, daily quote priority, one per date per language, statuses, IST times.
- Database: duplicate like, duplicate date-language, and posting as a non-administrator must all be refused; five Photo Quotes compared field by field.
- Browser on phone and desktop sizes: language switch, every menu item, feed, single post, share, Photo Quotes, Gallery, Videos, Poster Creator, Biography, sign-in page.
- Admin and signed-in flows need an account. Either you allow a temporary test administrator and test user (removed afterwards), or you follow a short checklist. The report lists exactly what was and was not tested.

## Please confirm

1. Text Quotes list is empty today, so nothing is migrated into Posts. Correct?
2. Videos page shows published video posts (selected language) plus anything added in the existing admin Videos screen (YouTube links). OK?
3. Favorites = saved posts; likes are separate. OK?
4. Comments appear immediately and you moderate afterwards (not approval-first). OK?
5. Bottom bar with a "More" menu on phones. OK?
6. May I raise the upload limit to 5 GB and create temporary test accounts for testing?
