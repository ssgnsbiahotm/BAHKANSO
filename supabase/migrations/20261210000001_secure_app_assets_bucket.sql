/*
# Restrict app-assets storage bucket (size + MIME types)

## What this does
1. Sets `file_size_limit = 5 * 1024 * 1024` (5 Mo) sur le bucket `app-assets`.
2. Restreint `allowed_mime_types` aux images uniquement (jpeg, png, webp, gif).

## Idempotency
- `UPDATE ... WHERE id = 'app-assets'` est idempotent : s'appliquer plusieurs fois produit le même état final.
- Ne crée ni ne supprime le bucket (déjà créé par la migration 20261115000001 / 20261210000000).

## Rollback
-- UPDATE storage.buckets SET file_size_limit = NULL, allowed_mime_types = NULL WHERE id = 'app-assets';
*/

UPDATE storage.buckets
SET file_size_limit = 5 * 1024 * 1024,
    allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif']
WHERE id = 'app-assets';

SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'app-assets';
