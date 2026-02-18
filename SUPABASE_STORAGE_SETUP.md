# Supabase Storage Setup (LYBR)

_Documentation refresh: 2026-02-18_

## Recent Pushes (2026-02-18)
- `bb348f8` — mobile Discover/Map UX updates.
- `07f17ed` — auth state/error handling improvements.
- Storage setup steps remain valid; no storage-policy changes were introduced by these pushes.

Project ID: `nvbmdvbmibfvfqxscsgm`

## 1) Buckets + Policies (run once in Supabase SQL Editor)

```sql
-- 1. Buckets
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

insert into storage.buckets (id, name, public)
values ('studios', 'studios', true)
on conflict (id) do update set public = excluded.public;

-- 2. Cleanup old policies (safe re-run)
drop policy if exists "avatars_public_read" on storage.objects;
drop policy if exists "avatars_user_insert_own_folder" on storage.objects;
drop policy if exists "avatars_user_update_own_folder" on storage.objects;
drop policy if exists "avatars_user_delete_own_folder" on storage.objects;

drop policy if exists "studios_public_read" on storage.objects;
drop policy if exists "studios_host_insert_own_studio_folder" on storage.objects;
drop policy if exists "studios_host_update_own_studio_folder" on storage.objects;
drop policy if exists "studios_host_delete_own_studio_folder" on storage.objects;

-- 3. Avatars policies
create policy "avatars_public_read"
on storage.objects
for select
to public
using (bucket_id = 'avatars');

create policy "avatars_user_insert_own_folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = 'public'
  and (storage.foldername(name))[2] = auth.uid()::text
);

create policy "avatars_user_update_own_folder"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = 'public'
  and (storage.foldername(name))[2] = auth.uid()::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = 'public'
  and (storage.foldername(name))[2] = auth.uid()::text
);

create policy "avatars_user_delete_own_folder"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = 'public'
  and (storage.foldername(name))[2] = auth.uid()::text
);

-- 4. Studios policies
-- Requires host ownership check against public."Studio".
create policy "studios_public_read"
on storage.objects
for select
to public
using (bucket_id = 'studios');

create policy "studios_host_insert_own_studio_folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'studios'
  and (storage.foldername(name))[1] = 'public'
  and exists (
    select 1
    from public."Studio" s
    where s.id = (storage.foldername(name))[2]
      and s."hostId" = auth.uid()::text
  )
);

create policy "studios_host_update_own_studio_folder"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'studios'
  and (storage.foldername(name))[1] = 'public'
  and exists (
    select 1
    from public."Studio" s
    where s.id = (storage.foldername(name))[2]
      and s."hostId" = auth.uid()::text
  )
)
with check (
  bucket_id = 'studios'
  and (storage.foldername(name))[1] = 'public'
  and exists (
    select 1
    from public."Studio" s
    where s.id = (storage.foldername(name))[2]
      and s."hostId" = auth.uid()::text
  )
);

create policy "studios_host_delete_own_studio_folder"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'studios'
  and (storage.foldername(name))[1] = 'public'
  and exists (
    select 1
    from public."Studio" s
    where s.id = (storage.foldername(name))[2]
      and s."hostId" = auth.uid()::text
  )
);
```

## 2) Environment Variables

### Web (`LYBR-web/.env`)
- `VITE_SUPABASE_URL=https://nvbmdvbmibfvfqxscsgm.supabase.co`
- `VITE_SUPABASE_ANON_KEY=...`

### Mobile (`LYBR-mobile/.env`)
- `EXPO_PUBLIC_SUPABASE_URL=https://nvbmdvbmibfvfqxscsgm.supabase.co`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY=...`

## 3) Implemented Upload Paths

- Avatars bucket: `avatars/public/{userId}/avatar.jpg` (upsert overwrite).
- Studios bucket: `studios/public/{studioId}/img-{timestamp}.jpg`.

## 4) End-to-End Test Flow

1. Start API + web/mobile.
2. Upload avatar from web profile edit.
3. Check `users.avatarUrl` updated in DB.
4. Reload profile and verify image is displayed.
5. Upload studio image from host studio edit page.
6. Save studio changes.
7. Check `studio.images` contains new URL.
8. Open studio detail page and verify gallery images render.
9. Upload avatar from mobile profile edit (camera or gallery).
10. Verify DB + mobile profile display after refresh.

## 5) Notes

- Buckets are public for CDN-friendly reads.
- Client-side compression is enabled before upload.
- Backend validates that image URLs point to expected Supabase bucket/path.
- Current app auth remains Nest JWT; if you enforce only `auth.uid()` storage writes, ensure frontend is also authenticated with Supabase Auth tokens.
