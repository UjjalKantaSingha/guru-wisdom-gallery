
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Share2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { SectionHeader } from "@/components/SectionHeader";
import { PostEngagement } from "@/components/PostEngagement";
import { getPublishedPosts, type Post } from "@/lib/posts";
import { pageHead } from "@/lib/head";
import { usePrefs } from "@/lib/prefs";
import { shareOrCopy } from "@/lib/share";

export const Route = createFileRoute("/quotes")({
  head: () => pageHead("Guru Wisdom Gallery", "Post", "Spiritual posts, photos and videos."),
  component: PostsPage,
});

function PostCard({ post }: { post: Post }) {
  const { pick } = usePrefs();

  const title = pick(post.title_en, post.title_hi, post.title_bn);
  const content = pick(post.content_en, post.content_hi, post.content_bn);

  async function sharePost() {
    const text = [title, content, post.media_url].filter(Boolean).join("\n");
    const result = await shareOrCopy(
      `${text}\n${window.location.origin}/quotes`,
      "Guru Wisdom Gallery",
    );
    if (result === "copied") toast.success("Link copied.");
    if (result === "failed") toast.error("Sharing failed.");
  }

  return (
    <article className="card-sacred mx-auto w-full max-w-2xl space-y-3 overflow-hidden p-4">
      {title && <h2 className="text-xl font-semibold">{title}</h2>}

      {post.post_type === "photo" && post.media_url && (
        <img
          src={post.media_url}
          alt={title || "Post photo"}
          className="max-h-[650px] w-full rounded-lg object-contain"
          loading="lazy"
        />
      )}

      {post.post_type === "video" && post.media_url && (
        <video
          src={post.media_url}
          controls
          playsInline
          preload="metadata"
          className="max-h-[650px] w-full rounded-lg"
        />
      )}

      {content && (
        <p className="whitespace-pre-wrap break-words leading-relaxed">
          {content}
        </p>
      )}

      {post.engagementId && post.engagementType ? (
        <PostEngagement
          contentType={post.engagementType}
          contentId={post.engagementId}
        />
      ) : null}

      <div className="border-t pt-2">
        <button
          type="button"
          onClick={() => void sharePost()}
          className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
        >
          <Share2 className="size-5" />
          Share
        </button>
      </div>
    </article>
  );
}

function PostsPage() {
  const { t, lang } = usePrefs();

  const list = useQuery({
    queryKey: ["posts", "published", lang],
    queryFn: () => getPublishedPosts(lang),
    refetchInterval: 60_000,
  });

  return (
    <AppShell>
      <div className="mx-auto max-w-5xl px-4 pt-8 pb-10">
        <SectionHeader title={t("quotes")} />

        {list.isLoading && (
          <p className="py-10 text-center text-muted-foreground">
            Loading posts...
          </p>
        )}

        {list.isError && (
          <p className="py-10 text-center text-destructive">
            Posts could not load. Please refresh.
          </p>
        )}

        {list.data && list.data.length > 0 && (
          <div className="mt-6 flex flex-col gap-5">
            {list.data.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}

        {list.data?.length === 0 && !list.isLoading && (
          <p className="card-sacred mt-6 p-10 text-center text-muted-foreground">
            No posts available yet.
          </p>
        )}
      </div>
    </AppShell>
  );
}
