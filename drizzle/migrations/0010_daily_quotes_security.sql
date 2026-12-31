-- Restrict public daily quote schedule access.
DROP POLICY IF EXISTS "Anyone can view" ON public.daily_quotes;
CREATE POLICY "Public can view today daily quote" ON public.daily_quotes FOR SELECT TO anon USING (quote_date = (now() AT TIME ZONE 'Asia/Kolkata')::date);
CREATE POLICY "Users can view today quote and admins all schedules" ON public.daily_quotes FOR SELECT TO authenticated USING (quote_date = (now() AT TIME ZONE 'Asia/Kolkata')::date OR (SELECT public.has_role((SELECT auth.uid()), 'admin')));
