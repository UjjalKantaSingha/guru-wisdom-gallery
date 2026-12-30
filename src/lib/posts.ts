import { supabase } from "@/integrations/supabase/client";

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
}

const db = supabase as any;

export async function getPublishedPosts(): Promise<Post[]> {
  const { data, error } = await db
    .from("posts")
    .select("*")
    .eq("status", "published")
    .not("published_at", "is", null)
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Post[];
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