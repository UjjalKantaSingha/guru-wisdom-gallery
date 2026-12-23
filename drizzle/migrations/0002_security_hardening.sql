-- Role checks only answer for the caller's own account.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role and _user_id = (select auth.uid())
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- Signing up never grants administrator rights; the owner's account is promoted separately.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  return new;
end $$;

-- Stored pictures are no longer readable directly; the app serves them through its own image address.
drop policy "Anyone can view media" on storage.objects;
create policy "Admins read media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));