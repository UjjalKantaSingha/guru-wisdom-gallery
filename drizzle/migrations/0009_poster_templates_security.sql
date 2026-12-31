-- Public users can read active poster templates only.
drop policy if exists "Anyone can view" on public.poster_templates;

create policy "Anyone can view active poster templates"
on public.poster_templates
for select
to anon
using (is_active = true);

-- Authenticated users can read active templates.
-- Admins can read all templates, including inactive ones.
create policy "Users and admins view poster templates"
on public.poster_templates
for select
to authenticated
using (
  is_active = true
  or (select public.has_role((select auth.uid()), 'admin'))
);
