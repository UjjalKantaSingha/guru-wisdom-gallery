drop policy "Admins read media" on storage.objects;
create policy "Anyone can view media" on storage.objects for select to anon, authenticated using (bucket_id = 'media');