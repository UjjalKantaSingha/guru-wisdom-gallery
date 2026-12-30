-- Secure shared engagement for posts and photo quotes.

CREATE TABLE public.post_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL CHECK (content_type IN ('post', 'photo_quote')),
  content_id uuid NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid()
    REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (content_type, content_id, user_id)
);

CREATE INDEX post_likes_content_idx
  ON public.post_likes (content_type, content_id);

CREATE TABLE public.post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL CHECK (content_type IN ('post', 'photo_quote')),
  content_id uuid NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid()
    REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL DEFAULT '',
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX post_comments_content_idx
  ON public.post_comments (content_type, content_id, created_at);

ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_comments ENABLE ROW LEVEL SECURITY;

-- Do not expose private user IDs through direct table access.
REVOKE ALL ON public.post_likes FROM anon, authenticated;
REVOKE ALL ON public.post_comments FROM anon, authenticated;

-- Visitors can read only public comment fields.
GRANT SELECT (id, content_type, content_id, author_name, body, created_at)
ON public.post_comments TO anon, authenticated;

-- Signed-in users can submit comments. The trigger sets identity and name.
GRANT INSERT (content_type, content_id, body)
ON public.post_comments TO authenticated;

CREATE POLICY "Visitors read comments on published content"
ON public.post_comments FOR SELECT TO anon, authenticated
USING (
  (content_type = 'post' AND EXISTS (
    SELECT 1 FROM public.posts p
    WHERE p.id = content_id
      AND p.status = 'published'
      AND p.published_at IS NOT NULL
      AND p.published_at <= now()
  ))
  OR
  (content_type = 'photo_quote' AND EXISTS (
    SELECT 1 FROM public.photo_quotes q
    WHERE q.id = content_id AND q.publish_at <= now()
  ))
);

CREATE POLICY "Signed-in users comment on published content"
ON public.post_comments FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND (
    (content_type = 'post' AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = content_id
        AND p.status = 'published'
        AND p.published_at IS NOT NULL
        AND p.published_at <= now()
    ))
    OR
    (content_type = 'photo_quote' AND EXISTS (
      SELECT 1 FROM public.photo_quotes q
      WHERE q.id = content_id AND q.publish_at <= now()
    ))
  )
);

-- Automatically attach the authenticated user's signup name.
CREATE OR REPLACE FUNCTION public.set_post_comment_author()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  account_name text;
  account_email text;
BEGIN
  NEW.user_id := auth.uid();

  SELECT raw_user_meta_data ->> 'display_name', email
  INTO account_name, account_email
  FROM auth.users
  WHERE id = NEW.user_id;

  NEW.author_name := COALESCE(
    NULLIF(btrim(account_name), ''),
    NULLIF(split_part(COALESCE(account_email, ''), '@', 1), ''),
    'User'
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER set_post_comment_author_before_insert
BEFORE INSERT ON public.post_comments
FOR EACH ROW EXECUTE FUNCTION public.set_post_comment_author();

-- Return Like count without exposing user IDs.
CREATE OR REPLACE FUNCTION public.get_post_like_count(
  p_content_type text,
  p_content_id uuid
)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)
  FROM public.post_likes l
  WHERE l.content_type = p_content_type
    AND l.content_id = p_content_id
    AND (
      (p_content_type = 'post' AND EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.id = p_content_id
          AND p.status = 'published'
          AND p.published_at IS NOT NULL
          AND p.published_at <= now()
      ))
      OR
      (p_content_type = 'photo_quote' AND EXISTS (
        SELECT 1 FROM public.photo_quotes q
        WHERE q.id = p_content_id AND q.publish_at <= now()
      ))
    );
$$;

-- Return whether the current user has liked this content.
CREATE OR REPLACE FUNCTION public.has_post_liked(
  p_content_type text,
  p_content_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.post_likes l
    WHERE l.content_type = p_content_type
      AND l.content_id = p_content_id
      AND l.user_id = auth.uid()
      AND (
        (p_content_type = 'post' AND EXISTS (
          SELECT 1 FROM public.posts p
          WHERE p.id = p_content_id
            AND p.status = 'published'
            AND p.published_at IS NOT NULL
            AND p.published_at <= now()
        ))
        OR
        (p_content_type = 'photo_quote' AND EXISTS (
          SELECT 1 FROM public.photo_quotes q
          WHERE q.id = p_content_id AND q.publish_at <= now()
        ))
      )
  );
$$;

-- Toggle Like. Returns true when liked, false when unliked.
CREATE OR REPLACE FUNCTION public.toggle_post_like(
  p_content_type text,
  p_content_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  existing_like uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to like content.';
  END IF;

  IF p_content_type NOT IN ('post', 'photo_quote') THEN
    RAISE EXCEPTION 'Invalid content type.';
  END IF;

  IF NOT (
    (p_content_type = 'post' AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = p_content_id
        AND p.status = 'published'
        AND p.published_at IS NOT NULL
        AND p.published_at <= now()
    ))
    OR
    (p_content_type = 'photo_quote' AND EXISTS (
      SELECT 1 FROM public.photo_quotes q
      WHERE q.id = p_content_id AND q.publish_at <= now()
    ))
  ) THEN
    RAISE EXCEPTION 'Content is not published or does not exist.';
  END IF;

  SELECT id INTO existing_like
  FROM public.post_likes
  WHERE content_type = p_content_type
    AND content_id = p_content_id
    AND user_id = auth.uid();

  IF existing_like IS NOT NULL THEN
    DELETE FROM public.post_likes WHERE id = existing_like;
    RETURN false;
  ELSE
    INSERT INTO public.post_likes (content_type, content_id, user_id)
    VALUES (p_content_type, p_content_id, auth.uid())
    ON CONFLICT (content_type, content_id, user_id) DO NOTHING;
    RETURN true;
  END IF;
END;
$$;

-- Authors and admins can delete comments through this function.
CREATE OR REPLACE FUNCTION public.delete_post_comment(p_comment_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in required.';
  END IF;

  DELETE FROM public.post_comments
  WHERE id = p_comment_id
    AND (
      user_id = auth.uid()
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
    );

  RETURN FOUND;
END;
$$;

-- Remove engagement when its original content is deleted.
CREATE OR REPLACE FUNCTION public.cleanup_post_engagement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.post_likes
  WHERE content_type = TG_ARGV[0] AND content_id = OLD.id;

  DELETE FROM public.post_comments
  WHERE content_type = TG_ARGV[0] AND content_id = OLD.id;

  RETURN OLD;
END;
$$;

CREATE TRIGGER cleanup_post_engagement_after_post_delete
AFTER DELETE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.cleanup_post_engagement('post');

CREATE TRIGGER cleanup_post_engagement_after_photo_quote_delete
AFTER DELETE ON public.photo_quotes
FOR EACH ROW EXECUTE FUNCTION public.cleanup_post_engagement('photo_quote');

REVOKE ALL ON FUNCTION public.set_post_comment_author() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cleanup_post_engagement() FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.get_post_like_count(text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.has_post_liked(text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.toggle_post_like(text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.delete_post_comment(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_post_like_count(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_post_like_count(text, uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.has_post_liked(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_post_like(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_post_comment(uuid) TO authenticated;
