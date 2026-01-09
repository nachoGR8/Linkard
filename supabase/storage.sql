-- Supabase Storage setup for card photos
-- Run this in Supabase SQL Editor AFTER creating the project.

-- Create bucket (public read)
insert into storage.buckets (id, name, public)
values ('card-photos', 'card-photos', true)
on conflict (id) do update set public = excluded.public;

-- Policies for storage.objects
-- Path convention: <user_id>/<card_id>/<filename>

-- Public read for card photos
drop policy if exists card_photos_public_read on storage.objects;
create policy "card_photos_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'card-photos');

-- Only owner can upload (insert)
drop policy if exists card_photos_owner_insert on storage.objects;
create policy "card_photos_owner_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'card-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Only owner can update metadata/overwrite
drop policy if exists card_photos_owner_update on storage.objects;
create policy "card_photos_owner_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'card-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'card-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Only owner can delete
drop policy if exists card_photos_owner_delete on storage.objects;
create policy "card_photos_owner_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'card-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
