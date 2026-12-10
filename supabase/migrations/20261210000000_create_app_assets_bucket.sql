/*
# Create app-assets storage bucket and RLS policies

## What this does
1. Creates the `app-assets` storage bucket if it does not exist (idempotent).
2. Sets RLS policies on storage.objects:
   - SELECT (read): public (anon + authenticated)
   - INSERT/UPDATE/DELETE: authenticated only

## Rollback
-- DELETE FROM storage.buckets WHERE name = 'app-assets';
-- DROP POLICY IF EXISTS "public_read_app_assets" ON storage.objects;
-- DROP POLICY IF EXISTS "auth_insert_app_assets" ON storage.objects;
-- DROP POLICY IF EXISTS "auth_update_app_assets" ON storage.objects;
-- DROP POLICY IF EXISTS "auth_delete_app_assets" ON storage.objects;
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('app-assets', 'app-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Public read access for app-assets bucket
DROP POLICY IF EXISTS "public_read_app_assets" ON storage.objects;
CREATE POLICY "public_read_app_assets"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'app-assets');

-- Authenticated can upload to app-assets
DROP POLICY IF EXISTS "auth_insert_app_assets" ON storage.objects;
CREATE POLICY "auth_insert_app_assets"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'app-assets');

-- Authenticated can update files in app-assets
DROP POLICY IF EXISTS "auth_update_app_assets" ON storage.objects;
CREATE POLICY "auth_update_app_assets"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'app-assets') WITH CHECK (bucket_id = 'app-assets');

-- Authenticated can delete from app-assets
DROP POLICY IF EXISTS "auth_delete_app_assets" ON storage.objects;
CREATE POLICY "auth_delete_app_assets"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'app-assets');

SELECT id, name, public
FROM storage.buckets
WHERE name = 'app-assets';
