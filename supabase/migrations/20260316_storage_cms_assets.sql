insert into storage.buckets (id, name, public)
values ('cms-assets', 'cms-assets', true)
on conflict (id) do update
set public = excluded.public;

drop policy if exists "cms_assets_public_read" on storage.objects;
create policy "cms_assets_public_read"
on storage.objects
for select
to public
using (bucket_id = 'cms-assets');

drop policy if exists "cms_assets_admin_insert" on storage.objects;
create policy "cms_assets_admin_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'cms-assets'
  and exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

drop policy if exists "cms_assets_admin_update" on storage.objects;
create policy "cms_assets_admin_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'cms-assets'
  and exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
)
with check (
  bucket_id = 'cms-assets'
  and exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);

drop policy if exists "cms_assets_admin_delete" on storage.objects;
create policy "cms_assets_admin_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'cms-assets'
  and exists (
    select 1
    from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'admin'
  )
);
