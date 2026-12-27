# Plan: three languages with per-language quotes and photo quotes

Nothing below has been started. No code or database change happens until you approve, and the app will not be published.

## What I found in the app today

- **Data (checked now):** 5 photo quotes (1–5 Jan 2027, each publishing at 4:00 am IST), 7 categories, 1 album, 4 gallery photos, 4 poster templates, your saved app details and profile photo. The Text Quotes list is **empty** (0 quotes), and there are no scheduled text quotes, videos or favorites yet.
- **Languages:** an earlier, unfinished change already added Bengali to the wording list and the settings structure, but most screens still handle only English and Hindi. Because of that, the preview currently has 5 build errors (Quotes and Poster pages).
- **Text quotes** store an English and a Hindi text on the same record; there is no "this quote is Bengali" concept.
- **Schedule:** the database allows only one scheduled text quote per date and only one photo quote per date, for all languages together.
- **Daily rotation** cycles through all published quotes regardless of language.
- **Security rules** (who can read and who can edit) apply to whole tables, so they keep working unchanged when columns are added.

## Backup and export procedure (you do this before approving; I wait)

I cannot see or create backups from here, so these steps are yours. I will not restore any backup, including the 25 December one.

1. **Check the daily backup:** More → Database → Manage → Backups. Note the newest date and time (shown in UTC). Do not press "Restore" on any row.
2. **Export the database:** More → Database → Manage → Settings → Export project data → Export data → Database → Export → Start export. Download the file from the emailed link (it is also saved under More → Storage). This copy holds all tables, records and accounts as they are now. One export is allowed per 24 hours.
3. **Save your uploaded pictures:** backups and exports do not include stored files. Open More → Storage and download the `media` folder contents (your profile photo and the five photo quote pictures). This plan never deletes, moves or renames a stored file.
4. Tell me the export is done. Right before the database change I also record the current values of every existing record (ids, dates, URLs, storage paths, publication times) and compare them again afterwards.

If something ever went wrong, the fix would be a corrective change on the current database, not a restore: a restore replaces the whole database with the snapshot and loses everything added after it.

## Steps

1. **Fix the 5 current build errors** so the preview builds again.
2. **One additive database change, only after you confirm your export is done** (details below): add a language to text quotes, scheduled text quotes and photo quotes; add Bengali fields for categories, albums, gallery captions and videos. Nothing is dropped or renamed. Your five photo quotes become English automatically, with ids, dates, pictures and publication times untouched.
3. **Language switch everywhere:** English / हिन्दी / বাংলা on the home page and in the header. All buttons, labels, messages and notifications in the visitor app and the Admin Dashboard read from the three-language wording list; I review and correct the Bengali wording.
4. **Text Quotes (admin):** a language selector (English, Hindi, Bengali) and one text box for that language. Save as draft or publish, edit, delete. A language filter on the list.
5. **Schedule (existing screen, extended):** choose language + date + quote. One text quote per date per language; the same date can hold English, Hindi and Bengali. Duplicates refused with a clear message. Any future date allowed (30 days and far beyond). Edit, reschedule and delete each entry. The calendar shows the language of each entry and gets a language filter.
6. **Photo Quotes (admin):** language selector for upload, per-picture date and time as today. One photo quote per date per language. Edit, replace, reschedule, delete each language version separately.
7. **Visitor app shows only the selected language:** Quotes, Photo Quotes, Daily Quote, Featured, Latest, search, Favorites and the Poster Creator's quote picker. Gallery, Videos and Poster Creator keep working as now, with Bengali labels, captions and titles added. When a language has no quote, a "nothing yet" message appears; another language is never substituted.
8. **Daily Quote order per language:** the text quote scheduled for today in that language → otherwise today's photo quote in that language → otherwise the automatic rotation, now only among that language's published quotes.
9. **Bengali for categories and settings:** Bengali name field for categories, albums and gallery captions; Bengali fields in App details (subtitle, Guru name, title, introduction, footer, section titles). I fill Bengali names for the 7 built-in categories. Guru identity fields in Bengali stay empty for you to enter; until then those labels show your English text. Existing English and Hindi values are not changed.
10. **Menus:** link Videos and Posters in the app and admin menus (section above).
11. **Tests and checks** (below), then a final report. No publishing.

## Existing features: nothing hidden, disabled or removed

- Videos, Gallery, Posters, the Poster Creator, Favorites, sign-in with Google, admin access, sharing and downloading all stay, working as they do today, whether or not their tables hold records. No page, menu entry, table, record, stored file, id, URL or security rule is removed or switched off.
- What I see today: the Videos page, the Poster Creator page and the admin Videos page exist and open at their own addresses, but are not linked in any menu (bottom bar: Home, Quotes, Photo Quotes, Gallery, Favorites).

## Menus: Videos and Posters linked again

- **Visitor app:** add **Videos** and **Posters** to the top menu and the bottom bar, linking to the existing Videos page and the existing Poster Creator. The "Make poster" button returns on each quote card, opening the existing Poster Creator. With seven items, the bottom bar slides sideways on narrow phones so every label stays readable.
- **Home page:** the existing Videos and Poster Creator sections are shown again in the section order saved in your settings.
- **Admin Dashboard:** add **Videos** to the admin menu and overview, linking to the existing admin Videos page. There is no admin page for poster designs in the project (it was never built), so, following "no new pages", the admin menu gets a **Poster Creator** link that opens the existing Poster Creator; your 4 poster templates stay as they are.
- No new pages and no duplicates: only links to what exists. Labels in English, Hindi and Bengali (Videos / वीडियो / ভিডিও, Posters / पोस्टर / পোস্টার).

## Decisions I propose (tell me if you want otherwise)

- For one language on one date, a scheduled text quote and a photo quote may both exist; the Daily Quote section shows the scheduled text quote first, as it does now.
- Favorites lists only saved quotes in the selected language, to honour "never show another language's quote". Saved favorites in other languages are kept and reappear when that language is selected.
- The app name stays as you saved it ("Haridas Goswami Maharaj Quotes"); you can change it in App details.

## Technical details

Single additive migration:

```text
quotes:        + language text not null default 'en' check in (en,hi,bn)
               + text text not null default ''
               backfill: text = text_en or text_hi; language = 'hi' when only Hindi filled
               (a record with both gets a second Hindi record; table is empty today)
               text_en / text_hi kept, marked DEPRECATED by comment
               + index (language, is_published, created_at desc, id)
daily_quotes:  + language text not null default 'en' check
               primary key (quote_date) -> (quote_date, language)   [table is empty]
photo_quotes:  + language text not null default 'en' check   -> 5 rows become 'en'
               unique index (quote_date) -> unique (quote_date, language)
categories:    + name_bn      albums: + name_bn
photos:        + caption_bn, description_bn
videos:        + title_bn, description_bn
```

- No DROP TABLE, DROP COLUMN, rename, type change, DELETE or UPDATE of existing values. The only rows written are the new `text`/`language` values on quotes (table empty today). Existing columns `text_en` / `text_hi` stay and keep their content.
- The two key changes, reviewed:
  - `daily_quotes` (0 rows): the "one per date" key becomes "one per date and language". A key change rewrites no rows. Every existing row would be English with a distinct date, so the new key always holds; the swap runs in one transaction and, if it failed, nothing would change.
  - `photo_quotes` (5 rows, distinct dates): the new unique key (date, language) is created first, then the old (date) key is removed, in the same transaction. The five rows are not rewritten; they only receive `language = 'en'` from the column default.
- Rollback, stated honestly: this change is safe to undo only while no Hindi or Bengali content has been added. Once two languages share a date, the old "one per date" keys cannot be put back, and removing the language columns would erase which language each record belongs to. I will therefore never roll back by dropping columns or deleting records; any later problem is fixed forward with another additive change. The old keys' definitions are kept in the migration notes for reference.
- Row-level security policies and grants are untouched; new columns fall under the existing rules. Generated types refresh after the migration.
- Code: `src/lib/data.ts` (all quote and photo-quote queries take the language), `src/lib/daily.ts` (rotation over one language's ids), `src/lib/schedule.ts` (duplicate check keyed by date + language), `prefs.tsx` (`pick` for settings labels only; quote text read from `text`), `AppShell`, `QuoteCard`, `PhotoLightbox`, home, quotes, photo-quotes, favorites, poster, and admin pages quotes, daily, photo-quotes, categories, gallery, details, overview. Existing components are reused; no new scheduling system, no new services.
- Scheduling stays as is: publication is decided by the stored time in the database, so it works with nobody signed in.

## Testing

- Build and type check; unit tests updated/added: rotation within one language, one text quote per date per language, one photo quote per date per language, no cross-language pick.
- Database check after migration: the five photo quotes compared field by field with today's values; duplicate date+language inserts refused.
- Browser, phone and desktop sizes: language switch on every visitor page, the new Videos and Posters menu links in all three languages, no cross-language content, gallery, photo quotes, videos page, poster creator, favorites prompt, sign-in page with Google button.
- Admin screens need a signed-in administrator, which I cannot do as you. I will ask you at that point either to allow a temporary test administrator (removed afterwards) or to walk through a short checklist yourself; the report will say clearly what was and was not tested.
