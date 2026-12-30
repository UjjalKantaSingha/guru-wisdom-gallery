import { useState } from "react";
import { Heart, MessageCircle, Send, Trash2 } from "lucide-react";

import { usePostEngagement, type EngagementType } from "@/hooks/use-post-engagement";

export function PostEngagement({
  contentType,
  contentId,
  dark = false,
}: {
  contentType: EngagementType;
  contentId: string;
  dark?: boolean;
}) {
  const [body, setBody] = useState("");
  const [showComments, setShowComments] = useState(false);

  const engagement = usePostEngagement(contentType, contentId);

  const muted = dark ? "text-white/65" : "text-muted-foreground";
  const border = dark ? "border-white/20" : "border-border";
  const field = dark
    ? "border-white/25 bg-white/10 text-white placeholder:text-white/50"
    : "border-input bg-background text-foreground";

  function submitComment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!body.trim()) return;
    engagement.addComment(body);
    setBody("");
  }

  return (
    <section className={`w-full space-y-3 border-t ${border} pt-3 text-left`}>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={engagement.toggleLike}
          disabled={engagement.isLiking}
          className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm transition ${
            engagement.liked
              ? "text-rose-500"
              : dark
                ? "text-white hover:bg-white/10"
                : "text-foreground hover:bg-muted"
          }`}
          aria-label={engagement.liked ? "Unlike" : "Like"}
        >
          <Heart className="size-5" fill={engagement.liked ? "currentColor" : "none"} />
          <span>{engagement.likeCount}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((value) => !value)}
          className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm ${
            dark ? "text-white hover:bg-white/10" : "text-foreground hover:bg-muted"
          }`}
        >
          <MessageCircle className="size-5" />
          <span>{engagement.comments.length}</span>
          <span>Comments</span>
        </button>
      </div>

      {showComments ? (
        <div className="space-y-3">
          {engagement.comments.length === 0 ? (
            <p className={`text-sm ${muted}`}>No comments yet.</p>
          ) : (
            <div className="max-h-48 space-y-3 overflow-y-auto">
              {engagement.comments.map((comment) => (
                <div key={comment.id} className={`rounded-lg p-3 ${dark ? "bg-white/10" : "bg-muted/60"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{comment.author_name}</p>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm">{comment.body}</p>
                      <p className={`mt-1 text-xs ${muted}`}>
                        {new Date(comment.created_at).toLocaleString()}
                      </p>
                    </div>
                    {engagement.signedIn ? (
                      <button
                        type="button"
                        onClick={() => engagement.deleteComment(comment)}
                        disabled={engagement.isDeletingComment}
                        className={`shrink-0 rounded p-1 ${muted}`}
                        aria-label="Delete comment"
                        title="Delete comment"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}

          {engagement.signedIn ? (
            <form onSubmit={submitComment} className="flex items-end gap-2">
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={2000}
                rows={2}
                placeholder="Write a comment..."
                className={`min-w-0 flex-1 resize-y rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary ${field}`}
              />
              <button
                type="submit"
                disabled={!body.trim() || engagement.isCommenting}
                className="rounded-full bg-primary p-3 text-primary-foreground disabled:opacity-50"
                aria-label="Post comment"
              >
                <Send className="size-4" />
              </button>
            </form>
          ) : (
            <p className={`text-sm ${muted}`}>Sign in to write a comment or like this quote.</p>
          )}
        </div>
      ) : null}
    </section>
  );
}
