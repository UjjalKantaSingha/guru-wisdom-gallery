import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

import { pickDailyQuoteId } from "./daily";
import { mergeSettings } from "./settings";

export type Quote = Tables<"quotes">;
export type Category = Tables<"categories">;
export type Album = Tables<"albums">;
export type Photo = Tables<"photos">;
export type Video = Tables<"videos">;
export type PhotoQuote = Tables<"photo_quotes">;
export type PosterTemplate = Tables<"poster_templates">;
export type DailyRow = Tables<"daily_quotes">;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: string | undefined): v is string {
  return typeof v === "string" && UUID.test(v);
}

export function ok<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/** Strips characters that would break the search filter. */
export function cleanTerm(q: string): string {
  return q.replace(/[,()%*\\"'.]/g, " ").trim().slice(0, 80);
}

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const res = await supabase.from("app_settings").select("data").eq("id", 1).maybeSingle();
    if (res.error) throw new Error(res.error.message);
    return mergeSettings(res.data?.data);
  },
  staleTime: 60_000,
});

export const categoriesQuery = queryOptions({
  queryKey: ["categories"],
  queryFn: async () =>
    ok(await supabase.from("categories").select("*").order("sort_order").order("name_en")),
  staleTime: 60_000,
});

export const featuredQuotesQuery = queryOptions({
  queryKey: ["quotes", "featured"],
  queryFn: async () =>
    ok(
      await supabase
        .from("quotes")
        .select("*")
        .eq("is_published", true)
        .eq("is_featured", true)
        .order("created_at", { ascending: false })
        .order("id")
        .limit(6),
    ),
});

export function latestQuotesQuery(count: number) {
  return queryOptions({
    queryKey: ["quotes", "latest", count],
    queryFn: async () =>
      ok(
        await supabase
          .from("quotes")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false })
          .order("id")
          .limit(count),
      ),
  });
}

export const QUOTES_PAGE = 24;

export function quotesInfinite(params: { q: string; cat: string }) {
  return infiniteQueryOptions({
    queryKey: ["quotes", "list", params],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      let qb = supabase
        .from("quotes")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .order("id")
        .range(pageParam, pageParam + QUOTES_PAGE - 1);
      if (isUuid(params.cat)) qb = qb.eq("category_id", params.cat);
      const term = cleanTerm(params.q);
      if (term) qb = qb.or(`text_en.ilike.%${term}%,text_hi.ilike.%${term}%`);
      return ok(await qb);
    },
    getNextPageParam: (last, all) =>
      last.length < QUOTES_PAGE ? undefined : all.reduce((n, p) => n + p.length, 0),
  });
}

async function publishedIdsOldestFirst(): Promise<string[]> {
  const ids: string[] = [];
  for (;;) {
    const page = ok(
      await supabase
        .from("quotes")
        .select("id")
        .eq("is_published", true)
        .order("created_at")
        .order("id")
        .range(ids.length, ids.length + 999),
    );
    ids.push(...page.map((r) => r.id));
    if (page.length < 1000) return ids;
  }
}

export function dailyQuoteQuery(date: string) {
  return queryOptions({
    queryKey: ["quotes", "daily", date],
    queryFn: async (): Promise<{ quote: Quote | null; scheduled: boolean }> => {
      const [row, ids] = await Promise.all([
        supabase.from("daily_quotes").select("quote_id").eq("quote_date", date).maybeSingle().then(ok),
        publishedIdsOldestFirst(),
      ]);
      const id = pickDailyQuoteId(date, row ? { [date]: row.quote_id } : {}, ids);
      if (!id) return { quote: null, scheduled: false };
      const quote = ok(await supabase.from("quotes").select("*").eq("id", id).maybeSingle());
      return { quote, scheduled: row?.quote_id === id };
    },
    staleTime: 60_000,
  });
}

export const albumsQuery = queryOptions({
  queryKey: ["albums"],
  queryFn: async () => ok(await supabase.from("albums").select("*").order("sort_order").order("name_en")),
});

export const photosQuery = queryOptions({
  queryKey: ["photos"],
  queryFn: async () =>
    ok(
      await supabase
        .from("photos")
        .select("*")
        .order("sort_order")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(1000),
    ),
});

// Visitors only get what has been published. The database enforces the same rule, so a
// scheduled item appears by itself once its time arrives, with nobody signed in.
export const photoQuotesQuery = queryOptions({
  queryKey: ["photo-quotes"],
  queryFn: async () =>
    ok(
      await supabase
        .from("photo_quotes")
        .select("*")
        .lte("publish_at", new Date().toISOString())
        .order("quote_date", { ascending: false })
        .order("created_at", { ascending: false })
        .order("id")
        .limit(1000),
    ),
});

/** The published photo quote dated today, shown with the daily quote. */
export function dailyPhotoQuoteQuery(date: string) {
  return queryOptions({
    queryKey: ["photo-quotes", "daily", date],
    queryFn: async (): Promise<PhotoQuote | null> => {
      const rows = ok(
        await supabase
          .from("photo_quotes")
          .select("*")
          .eq("quote_date", date)
          .lte("publish_at", new Date().toISOString())
          .order("publish_at", { ascending: false })
          .order("id")
          .limit(1),
      );
      return rows[0] ?? null;
    },
    staleTime: 60_000,
  });
}

/** Every photo quote, drafts and scheduled ones included (administrators only). */
export const adminPhotoQuotesQuery = queryOptions({
  queryKey: ["photo-quotes", "admin"],
  queryFn: async () => {
    const rows: PhotoQuote[] = [];
    for (;;) {
      const page = ok(
        await supabase
          .from("photo_quotes")
          .select("*")
          .order("quote_date", { ascending: false })
          .order("id")
          .range(rows.length, rows.length + 999),
      );
      rows.push(...page);
      if (page.length < 1000) return rows;
    }
  },
});

export const videosQuery = queryOptions({
  queryKey: ["videos"],
  queryFn: async () =>
    ok(
      await supabase
        .from("videos")
        .select("*")
        .lte("publish_at", new Date().toISOString())
        .order("sort_order")
        .order("publish_at", { ascending: false })
        .order("id")
        .limit(1000),
    ),
});

/** Every video, drafts and scheduled ones included (administrators only). */
export const adminVideosQuery = queryOptions({
  queryKey: ["videos", "admin"],
  queryFn: async () => {
    const rows: Video[] = [];
    for (;;) {
      const page = ok(
        await supabase
          .from("videos")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id")
          .range(rows.length, rows.length + 999),
      );
      rows.push(...page);
      if (page.length < 1000) return rows;
    }
  },
});

export const posterTemplatesQuery = queryOptions({
  queryKey: ["poster-templates"],
  queryFn: async () =>
    ok(await supabase.from("poster_templates").select("*").order("sort_order").order("name")),
});

/** Quotes offered in pickers (poster creator, daily schedule): newest first, optional search. */
export function quotePickerQuery(q: string, includeUnpublished = false) {
  return queryOptions({
    queryKey: ["quotes", "picker", q, includeUnpublished],
    queryFn: async () => {
      let qb = supabase
        .from("quotes")
        .select("*")
        .order("created_at", { ascending: false })
        .order("id")
        .limit(60);
      if (!includeUnpublished) qb = qb.eq("is_published", true);
      const term = cleanTerm(q);
      if (term) qb = qb.or(`text_en.ilike.%${term}%,text_hi.ilike.%${term}%`);
      return ok(await qb);
    },
  });
}

export function quoteByIdQuery(id: string) {
  return queryOptions({
    queryKey: ["quotes", "one", id],
    queryFn: async () => ok(await supabase.from("quotes").select("*").eq("id", id).maybeSingle()),
  });
}

/** Dates that already have a scheduled text quote (administrators' duplicate check). */
export const scheduledTextDatesQuery = queryOptions({
  queryKey: ["admin", "daily", "dates"],
  queryFn: async () =>
    ok(await supabase.from("daily_quotes").select("quote_date").order("quote_date", { ascending: false }).limit(1000)).map(
      (r) => r.quote_date,
    ),
});
