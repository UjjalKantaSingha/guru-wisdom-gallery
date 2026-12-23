
create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  else
    insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.app_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_hi text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  text_en text not null default '',
  text_hi text not null default '',
  source text not null default '',
  category_id uuid references public.categories(id) on delete set null,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create index quotes_category_id_idx on public.quotes (category_id);
create index quotes_created_at_idx on public.quotes (created_at desc, id);

create table public.daily_quotes (
  quote_date date primary key,
  quote_id uuid not null references public.quotes(id) on delete cascade
);
create index daily_quotes_quote_id_idx on public.daily_quotes (quote_id);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  name_en text not null,
  name_hi text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  album_id uuid references public.albums(id) on delete set null,
  url text not null,
  storage_path text,
  caption_en text not null default '',
  caption_hi text not null default '',
  description_en text not null default '',
  description_hi text not null default '',
  use_for_posters boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index photos_album_id_idx on public.photos (album_id);
create index photos_created_at_idx on public.photos (created_at desc, id);

create table public.videos (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_hi text not null default '',
  description_en text not null default '',
  description_hi text not null default '',
  youtube_url text not null,
  category text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.poster_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  config jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.favorites (
  user_id uuid not null,
  quote_id uuid not null references public.quotes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, quote_id)
);
create index favorites_quote_id_idx on public.favorites (quote_id);

grant select on public.app_settings, public.categories, public.quotes, public.daily_quotes, public.albums, public.photos, public.videos, public.poster_templates to anon;
grant select, insert, update, delete on public.app_settings, public.categories, public.quotes, public.daily_quotes, public.albums, public.photos, public.videos, public.poster_templates, public.favorites to authenticated;
grant all on public.app_settings, public.categories, public.quotes, public.daily_quotes, public.albums, public.photos, public.videos, public.poster_templates, public.favorites to service_role;

alter table public.app_settings enable row level security;
alter table public.categories enable row level security;
alter table public.quotes enable row level security;
alter table public.daily_quotes enable row level security;
alter table public.albums enable row level security;
alter table public.photos enable row level security;
alter table public.videos enable row level security;
alter table public.poster_templates enable row level security;
alter table public.favorites enable row level security;

do $$
declare t text;
begin
  foreach t in array array['app_settings','categories','daily_quotes','albums','photos','videos','poster_templates'] loop
    execute format('create policy "Anyone can view" on public.%I for select to anon, authenticated using (true)', t);
  end loop;
  foreach t in array array['app_settings','categories','quotes','daily_quotes','albums','photos','videos','poster_templates'] loop
    execute format('create policy "Admins can add" on public.%I for insert to authenticated with check ((select public.has_role((select auth.uid()), ''admin'')))', t);
    execute format('create policy "Admins can edit" on public.%I for update to authenticated using ((select public.has_role((select auth.uid()), ''admin''))) with check ((select public.has_role((select auth.uid()), ''admin'')))', t);
    execute format('create policy "Admins can delete" on public.%I for delete to authenticated using ((select public.has_role((select auth.uid()), ''admin'')))', t);
  end loop;
end $$;

create policy "Visitors view published quotes" on public.quotes for select to anon using (is_published);
create policy "Signed-in view published, admins all" on public.quotes for select to authenticated
  using (is_published or (select public.has_role((select auth.uid()), 'admin')));

create policy "Own favorites read" on public.favorites for select to authenticated using (user_id = (select auth.uid()));
create policy "Own favorites add" on public.favorites for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Own favorites remove" on public.favorites for delete to authenticated using (user_id = (select auth.uid()));

create policy "Admins read media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));

insert into public.app_settings (id, data) values (1, '{}'::jsonb);

insert into public.categories (id, name_en, name_hi, sort_order) values
  ('00000000-0000-0000-0000-000000000101', 'Spiritual Teachings', 'आध्यात्मिक उपदेश', 1),
  ('00000000-0000-0000-0000-000000000102', 'Bhakti and Devotion', 'भक्ति और समर्पण', 2),
  ('00000000-0000-0000-0000-000000000103', 'Krishna Consciousness', 'कृष्ण भावनामृत', 3),
  ('00000000-0000-0000-0000-000000000104', 'Spiritual Wisdom', 'आध्यात्मिक ज्ञान', 4),
  ('00000000-0000-0000-0000-000000000105', 'Daily Inspiration', 'दैनिक प्रेरणा', 5),
  ('00000000-0000-0000-0000-000000000106', 'Guru''s Instructions', 'गुरु के निर्देश', 6),
  ('00000000-0000-0000-0000-000000000107', 'Life Lessons', 'जीवन की सीख', 7);

insert into public.quotes (text_en, text_hi, source, category_id, is_featured) values
  ('Sample quote — this is placeholder text. Replace it with an authentic teaching from the Admin Dashboard.', 'नमूना उद्धरण — यह केवल उदाहरण पाठ है। कृपया एडमिन डैशबोर्ड से प्रामाणिक उपदेश जोड़ें।', 'Sample', '00000000-0000-0000-0000-000000000101', true),
  ('Sample quote — your Guru''s verified words will appear here once you add them.', 'नमूना उद्धरण — आपके गुरु के प्रमाणित वचन जोड़ने के बाद यहाँ दिखाई देंगे।', 'Sample', '00000000-0000-0000-0000-000000000105', true),
  ('Sample quote — add Hindi and English versions of each teaching in the Admin Dashboard.', 'नमूना उद्धरण — प्रत्येक उपदेश का हिंदी और अंग्रेज़ी रूप एडमिन डैशबोर्ड में जोड़ें।', 'Sample', '00000000-0000-0000-0000-000000000102', false);

insert into public.poster_templates (name, config, sort_order) values
  ('Saffron Dawn', '{"bgType":"gradient","bgFrom":"#f59e0b","bgTo":"#c2410c","bgImage":"","overlay":"#3b1203","overlayOpacity":0.35,"fontFamily":"Cormorant Garamond","textColor":"#fff8eb","accentColor":"#fde68a","align":"center","posY":50,"fontScale":1,"showAttribution":true,"attributionStyle":"dash","frame":"double"}', 1),
  ('Cream Parchment', '{"bgType":"gradient","bgFrom":"#fffaf0","bgTo":"#f6e4c0","bgImage":"","overlay":"#000000","overlayOpacity":0,"fontFamily":"Playfair Display","textColor":"#5b2c06","accentColor":"#c2710c","align":"center","posY":50,"fontScale":1,"showAttribution":true,"attributionStyle":"caps","frame":"border"}', 2),
  ('Temple Night', '{"bgType":"gradient","bgFrom":"#3b1203","bgTo":"#120602","bgImage":"","overlay":"#000000","overlayOpacity":0.2,"fontFamily":"Marcellus","textColor":"#fde9c2","accentColor":"#f5b942","align":"center","posY":50,"fontScale":1,"showAttribution":true,"attributionStyle":"caps","frame":"double"}', 3),
  ('Golden Glow', '{"bgType":"gradient","bgFrom":"#fde68a","bgTo":"#f59e0b","bgImage":"","overlay":"#7c2d12","overlayOpacity":0.15,"fontFamily":"Cormorant Garamond","textColor":"#431407","accentColor":"#7c2d12","align":"left","posY":62,"fontScale":1,"showAttribution":true,"attributionStyle":"dash","frame":"none"}', 4);
