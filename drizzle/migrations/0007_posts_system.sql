-- Create a separate posts system. Existing quotes and other tables remain untouched.
CREATE TABLE public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  post_type text NOT NULL
    CHECK (post_type IN ('text', 'photo', 'video')),

  title_en text NOT NULL DEFAULT '',
  title_hi text NOT NULL DEFAULT '',
  title_bn text NOT NULL DEFAULT '',

  content_en text NOT NULL DEFAULT '',
  content_hi text NOT NULL DEFAULT '',
  content_bn text NOT NULL DEFAULT '',

  media_url text NOT NULL DEFAULT '',
  storage_path text,

  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published')),

  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX posts_created_at_idx
  ON public.posts (created_at DESC);

CREATE INDEX posts_published_at_idx
  ON public.posts (published_at DESC);

CREATE INDEX posts_type_status_idx
  ON public.posts (post_type, status);

ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- Visitors can only see published posts.
CREATE POLICY "Visitors view published posts"
  ON public.posts FOR SELECT TO anon
  USING (
    status = 'published'
    AND published_at IS NOT NULL
    AND published_at <= now()
  );

-- Signed-in users see published posts; admins can see all posts.
CREATE POLICY "Signed-in view published posts, admins all"
  ON public.posts FOR SELECT TO authenticated
  USING (
    (
      status = 'published'
      AND published_at IS NOT NULL
      AND published_at <= now()
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

-- Only administrators can create posts.
CREATE POLICY "Admins add posts"
  ON public.posts FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

-- Only administrators can edit posts.
CREATE POLICY "Admins edit posts"
  ON public.posts FOR UPDATE TO authenticated
  USING (
    (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  )
  WITH CHECK (
    (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

-- Only administrators can delete posts.
CREATE POLICY "Admins delete posts"
  ON public.posts FOR DELETE TO authenticated
  USING (
    (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );
