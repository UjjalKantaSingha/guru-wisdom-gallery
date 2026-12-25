ALTER TABLE public.photo_quotes ADD COLUMN publish_at timestamptz;
UPDATE public.photo_quotes SET publish_at = created_at WHERE publish_at IS NULL;
CREATE INDEX photo_quotes_publish_at_idx ON public.photo_quotes (publish_at);
CREATE INDEX photo_quotes_quote_date_idx ON public.photo_quotes (quote_date);

ALTER TABLE public.videos
  ADD COLUMN video_url text NOT NULL DEFAULT '',
  ADD COLUMN storage_path text,
  ADD COLUMN thumbnail_url text NOT NULL DEFAULT '',
  ADD COLUMN publish_at timestamptz;
ALTER TABLE public.videos ALTER COLUMN youtube_url SET DEFAULT '';
UPDATE public.videos SET publish_at = created_at WHERE publish_at IS NULL;
CREATE INDEX videos_publish_at_idx ON public.videos (publish_at);

DROP POLICY "Anyone can view" ON public.photo_quotes;
CREATE POLICY "Visitors view published photo quotes" ON public.photo_quotes
  FOR SELECT TO anon USING (publish_at <= now());
CREATE POLICY "Signed-in view published, admins all" ON public.photo_quotes
  FOR SELECT TO authenticated
  USING (publish_at <= now() OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

DROP POLICY "Anyone can view" ON public.videos;
CREATE POLICY "Visitors view published videos" ON public.videos
  FOR SELECT TO anon USING (publish_at <= now());
CREATE POLICY "Signed-in view published, admins all" ON public.videos
  FOR SELECT TO authenticated
  USING (publish_at <= now() OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "Admins read videos" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'videos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins upload videos" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'videos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins update videos" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'videos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK (bucket_id = 'videos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins delete videos" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'videos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));