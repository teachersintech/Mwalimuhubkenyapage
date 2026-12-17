-- Mwalimu Hub Kenya — Migration 004: Supabase Storage Buckets & Access Policies
-- Configures public media storage separately from private institutional documents and private ticket artifacts.

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    -- 1. Public Media Bucket (logos, event banners, news imagery, team portraits)
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'public-media',
      'public-media',
      true,
      10485760,
      array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'video/mp4']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;

    -- 2. Private Documents Bucket (restricted institutional files, drafts, reports)
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'private-documents',
      'private-documents',
      false,
      20971520,
      array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/csv']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;

    -- 3. Private Tickets Bucket (generated PDF passes & QR payloads scoped per user UID folder)
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'private-tickets',
      'private-tickets',
      false,
      5242880,
      array['application/pdf', 'image/png']
    )
    on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;
  end if;
end;
$$;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'objects'
  ) then
    begin
      -- Public Media: anyone can view; editorial staff can upload/update; admins can delete
      execute 'drop policy if exists storage_public_media_read on storage.objects';
      execute $p$
        create policy storage_public_media_read on storage.objects
          for select using (bucket_id = 'public-media')
      $p$;

      execute 'drop policy if exists storage_public_media_write on storage.objects';
      execute $p$
        create policy storage_public_media_write on storage.objects
          for insert with check (bucket_id = 'public-media' and public.is_editorial_staff())
      $p$;

      execute 'drop policy if exists storage_public_media_update on storage.objects';
      execute $p$
        create policy storage_public_media_update on storage.objects
          for update using (bucket_id = 'public-media' and public.is_editorial_staff())
          with check (bucket_id = 'public-media' and public.is_editorial_staff())
      $p$;

      execute 'drop policy if exists storage_public_media_delete on storage.objects';
      execute $p$
        create policy storage_public_media_delete on storage.objects
          for delete using (bucket_id = 'public-media' and public.is_admin())
      $p$;

      -- Private Documents: editorial staff & admins only (owner UID folder also readable if assigned)
      execute 'drop policy if exists storage_private_docs_read on storage.objects';
      execute $p$
        create policy storage_private_docs_read on storage.objects
          for select using (
            bucket_id = 'private-documents'
            and (
              public.is_editorial_staff()
              or (auth.uid() is not null and split_part(name, '/', 1) = auth.uid()::text)
            )
          )
      $p$;

      execute 'drop policy if exists storage_private_docs_write on storage.objects';
      execute $p$
        create policy storage_private_docs_write on storage.objects
          for insert with check (bucket_id = 'private-documents' and public.is_editorial_staff())
      $p$;

      execute 'drop policy if exists storage_private_docs_delete on storage.objects';
      execute $p$
        create policy storage_private_docs_delete on storage.objects
          for delete using (bucket_id = 'private-documents' and public.is_admin())
      $p$;

      -- Private Tickets: strictly owner (by leading UID path segment) or organiser/admin; no client writes
      execute 'drop policy if exists storage_private_tickets_read on storage.objects';
      execute $p$
        create policy storage_private_tickets_read on storage.objects
          for select using (
            bucket_id = 'private-tickets'
            and (
              public.is_event_operator()
              or (auth.uid() is not null and split_part(name, '/', 1) = auth.uid()::text)
            )
          )
      $p$;
    exception
      when insufficient_privilege then
        raise notice 'Skipping storage.objects policy update due to role ownership; configure via Supabase Storage UI if needed.';
    end;
  end if;
end;
$$;
