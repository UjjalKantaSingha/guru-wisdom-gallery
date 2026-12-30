import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/settings";

export type PostType = "text" | "photo" | "video";
export type PostStatus = "draft" | "published";

export interface Post {
  id: string;
  post_type: PostType;
  title_en: string;
  title_hi: string;
  title_bn: string;
  content_en: string;
  content_hi: string;
  content_bn: string;
  media_url: string;
  storage_path: string | null;
  status: PostStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  engagementId?: string;
  engagementType?: "post" | "photo_quote";
}

const db = supabase as any;

export async function getPublishedPosts(lang: Lang): Promise<Post[]> {
  const now = new Date().toISOString();

  const [postsResult, photoQuotesResult] = await Promise.all([
    db
      .from("posts")
      .select("*")
      .eq("status", "published")
      .not("published_at", "is", null)
      .lte("published_at", now)
      .order("published_at", { ascending: false }),

    db
      .from("photo_quotes")
      .select("id, title, language, url, storage_path, publish_at, created_at")
      .eq("language", lang)
      .not("publish_at", "is", null)
      .lte("publish_at", now),
  ]);

  if (postsResult.error) throw postsResult.error;
  if (photoQuotesResult.error) throw photoQuotesResult.error;

  const regularPosts = ((postsResult.data ?? []) as Post[]).map((post) => ({ ...post, engagementId: post.id, engagementType: "post" as const }));

  const photoQuotePosts: Post[] = (photoQuotesResult.data ?? []).map((quote: any) => ({
    id: `photo-quote-${quote.id}`,
    engagementId: quote.id,
    engagementType: "photo_quote" as const,
    post_type: "photo",
    title_en: quote.language === "en" ? quote.title : "",
    title_hi: quote.language === "hi" ? quote.title : "",
    title_bn: quote.language === "bn" ? quote.title : "",
    content_en: "",
    content_hi: "",
    content_bn: "",
    media_url: quote.url,
    storage_path: quote.storage_path ?? null,
    status: "published",
    published_at: quote.publish_at,
    created_at: quote.created_at,
    updated_at: quote.created_at,
  }));

  return [...regularPosts, ...photoQuotePosts].sort(
    (a, b) =>
      new Date(b.published_at ?? b.created_at).getTime() -
      new Date(a.published_at ?? a.created_at).getTime(),
  );
}

export async function getAdminPosts(): Promise<Post[]> {
  const { data, error } = await db
    .from("posts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Post[];
}

export async function createPost(
  post: Omit<Post, "id" | "created_at" | "updated_at">,
): Promise<Post> {
  const { data, error } = await db
    .from("posts")
    .insert(post)
    .select("*")
    .single();

  if (error) throw error;
  return data as Post;
}

export async function updatePost(
  id: string,
  changes: Partial<Omit<Post, "id" | "created_at">>,
): Promise<Post> {
  const { data, error } = await db
    .from("posts")
    .update({ ...changes, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Post;
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await db
    .from("posts")
    .delete()
    .eq("id", id);

  if (error) throw error;
}