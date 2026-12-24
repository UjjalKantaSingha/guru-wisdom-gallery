CREATE TABLE public.photo_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  quote_date date NOT NULL DEFAULT current_date,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  url text NOT NULL,
  storage_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX photo_quotes_category_id_idx ON public.photo_quotes (category_id);
CREATE INDEX photo_quotes_date_idx ON public.photo_quotes (quote_date DESC, created_at DESC, id);

GRANT SELECT ON public.photo_quotes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photo_quotes TO authenticated;
GRANT ALL ON public.photo_quotes TO service_role;

ALTER TABLE public.photo_quotes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view" ON public.photo_quotes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add" ON public.photo_quotes FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can edit" ON public.photo_quotes FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete" ON public.photo_quotes FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));