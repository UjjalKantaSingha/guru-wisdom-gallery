import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

export type EngagementType = "post" | "photo_quote";

export interface PostComment {
  id: string;
  content_type: EngagementType;
  content_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

const db = supabase as unknown as SupabaseClient;

export function usePostEngagement(
  contentType: EngagementType,
  contentId: string,
) {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const likeKey = ["engagement", "likes", contentType, contentId];
  const commentKey = ["engagement", "comments", contentType, contentId];

  const likes = useQuery({
    queryKey: likeKey,
    enabled: Boolean(contentId),
    queryFn: async () => {
      const countRequest = await db.rpc("get_post_like_count", {
        p_content_type: contentType,
        p_content_id: contentId,
      });

      if (countRequest.error) throw new Error(countRequest.error.message);

      let liked = false;

      if (user?.id) {
        const likedRequest = await db.rpc("has_post_liked", {
          p_content_type: contentType,
          p_content_id: contentId,
        });

        if (likedRequest.error) throw new Error(likedRequest.error.message);
        liked = likedRequest.data === true;
      }

      return {
        count: Number(countRequest.data ?? 0),
        liked,
      };
    },
  });

  const comments = useQuery({
    queryKey: commentKey,
    enabled: Boolean(contentId),
    queryFn: async (): Promise<PostComment[]> => {
      const { data, error } = await db
        .from("post_comments")
        .select("id, content_type, content_id, author_name, body, created_at")
        .eq("content_type", contentType)
        .eq("content_id", contentId)
        .order("created_at", { ascending: true });

      if (error) throw new Error(error.message);
      return (data ?? []) as PostComment[];
    },
  });

  const likeMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await db.rpc("toggle_post_like", {
        p_content_type: contentType,
        p_content_id: contentId,
      });

      if (error) throw new Error(error.message);
      return data === true;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: likeKey });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const commentMutation = useMutation({
    mutationFn: async (body: string) => {
      const cleanBody = body.trim();

      if (!cleanBody || cleanBody.length > 2000) {
        throw new Error("Comment must be between 1 and 2000 characters.");
      }

      const { error } = await db.from("post_comments").insert({
        content_type: contentType,
        content_id: contentId,
        body: cleanBody,
      });

      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      toast.success("Comment added.");
      void queryClient.invalidateQueries({ queryKey: commentKey });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const { data, error } = await db.rpc("delete_post_comment", {
        p_comment_id: commentId,
      });

      if (error) throw new Error(error.message);
      if (data !== true) throw new Error("You cannot delete this comment.");
    },
    onSuccess: () => {
      toast.success("Comment deleted.");
      void queryClient.invalidateQueries({ queryKey: commentKey });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function requireSignIn() {
    toast("Please sign in first.", {
      action: {
        label: "Sign in",
        onClick: () => void navigate({ to: "/auth" }),
      },
    });
  }

  function toggleLike() {
    if (!user?.id) {
      requireSignIn();
      return;
    }
    likeMutation.mutate();
  }

  function addComment(body: string) {
    if (!user?.id) {
      requireSignIn();
      return;
    }
    commentMutation.mutate(body);
  }

  function deleteComment(comment: PostComment) {
    if (!user?.id) {
      requireSignIn();
      return;
    }

    if (comment.author_name && !isAdmin) {
      // Ownership is enforced securely by the database function.
    }

    deleteMutation.mutate(comment.id);
  }

  return {
    likeCount: likes.data?.count ?? 0,
    liked: likes.data?.liked ?? false,
    comments: comments.data ?? [],
    signedIn: Boolean(user?.id),
    isAdmin,
    isLoading: likes.isLoading || comments.isLoading,
    isLiking: likeMutation.isPending,
    isCommenting: commentMutation.isPending,
    isDeletingComment: deleteMutation.isPending,
    toggleLike,
    addComment,
    deleteComment,
  };
}
