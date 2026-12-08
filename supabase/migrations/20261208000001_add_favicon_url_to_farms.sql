-- Ajout de la colonne favicon_url à la table farms pour le stockage
-- de l'URL du favicon personnalisé (upload via le module Configuration).
-- Idempotente : ADD COLUMN IF NOT EXISTS, safe à rejouer.
ALTER TABLE public.farms
  ADD COLUMN IF NOT EXISTS favicon_url text;

COMMENT ON COLUMN public.farms.favicon_url IS
  'URL publique du favicon personnalisé de l exploitation (bucket app-assets)';

-- Script de retour (rollout) : supprimer la colonne si nécessaire.
-- ALTER TABLE public.farms DROP COLUMN IF EXISTS favicon_url;
