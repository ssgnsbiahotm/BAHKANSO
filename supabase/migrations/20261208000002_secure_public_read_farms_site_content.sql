-- Sécurisation de la lecture publique : farms et site_content
--
-- Problème : les politiques public_read_farms et public_read_site_content exposent
-- toutes les colonnes aux utilisateurs anonymes (anon) via USING (true).
--
-- Solution : créer des vues publiques ne révélant que les colonnes nécessaires à
-- la landing page, révoquer l'accès direct aux tables pour anon, et remplacer les
-- politiques publiques par des politiques sur les vues.
--
-- Ce fichier s'écrit sans être appliqué (validation utilisateur requise avant application).

-- ----------------------------------------------------------------------------
-- 1. Vues publiques avec colonnes limitées
-- ----------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.public_farm_info AS
  SELECT id, name, location, logo_url
  FROM public.farms;

CREATE OR REPLACE VIEW public.public_site_content AS
  SELECT key, value
  FROM public.site_content;

-- ----------------------------------------------------------------------------
-- 2. Droits de lecture sur les vues pour anon et authenticated
-- ----------------------------------------------------------------------------

GRANT SELECT ON public.public_farm_info TO anon, authenticated;
GRANT SELECT ON public.public_site_content TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Retrait des politiques publiques sur les tables (accès direct anonyme supprimé)
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "public_read_farms" ON public.farms;
DROP POLICY IF EXISTS "public_read_site_content" ON public.site_content;
DROP POLICY IF EXISTS "anon_select_site_content" ON public.site_content;
DROP POLICY IF EXISTS "rls_select_site_content" ON public.site_content;

-- Les tables restent lisibles par authenticated via leurs autres politiques existantes,
-- mais anon n'a plus de politique de lecture directe sur farms ni site_content.

-- ----------------------------------------------------------------------------
-- 4. Garde-fous (lèvent une exception si l'état n'est pas conforme)
-- ----------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_views
    WHERE schemaname = 'public' AND viewname = 'public_farm_info'
  ) THEN
    RAISE EXCEPTION 'La vue public_farm_info n a pas été créée';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_views
    WHERE schemaname = 'public' AND viewname = 'public_site_content'
  ) THEN
    RAISE EXCEPTION 'La vue public_site_content n a pas été créée';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- Commentaires
-- ----------------------------------------------------------------------------

COMMENT ON VIEW public.public_farm_info IS
  'Vue publique limitée de la ferme pour la landing page (id, name, location, logo_url).';
COMMENT ON VIEW public.public_site_content IS
  'Vue publique limitée du contenu de site pour la landing page (key, value).';
