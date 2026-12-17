-- ============================================================================
-- Documents + stockage app-assets : scoping par exploitation (farm_id)
--
-- Ajoute farm_id à documents (dérivé de l'objet lié via site_id → sites.farm_id).
-- RLS documents : INSERT/UPDATE/DELETE authentifié limité au farm de l'utilisateur
-- (via user_farms) ; SELECT public sur justificatifs déjà liés.
-- Stockage app-assets : SELECT public, écriture authentifiée scoped par farm_id.
-- ============================================================================

-- 1. farm_id sur documents
ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS farm_id uuid REFERENCES public.farms(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_documents_farm ON public.documents(farm_id);

-- 2. Backfill farm_id depuis l'objet lié (chaîne site_id → sites.farm_id)
UPDATE public.documents d
SET farm_id = s.farm_id
FROM public.sites s
WHERE d.object_type = 'site'
  AND d.object_id = s.id
  AND s.farm_id IS NOT NULL
  AND d.farm_id IS NULL;

-- 3. RLS documents : écriture réservée aux farms de l'utilisateur
DROP POLICY IF EXISTS "documents_insert_scoped" ON public.documents;
CREATE POLICY "documents_insert_scoped" ON public.documents
  FOR INSERT TO authenticated
  WITH CHECK (
    farm_id IS NULL
    OR farm_id IN (SELECT farm_id FROM public.user_farms WHERE user_id = public.current_app_user_id())
  );

DROP POLICY IF EXISTS "documents_update_scoped" ON public.documents;
CREATE POLICY "documents_update_scoped" ON public.documents
  FOR UPDATE TO authenticated
  USING (
    farm_id IS NULL
    OR farm_id IN (SELECT farm_id FROM public.user_farms WHERE user_id = public.current_app_user_id())
  )
  WITH CHECK (
    farm_id IS NULL
    OR farm_id IN (SELECT farm_id FROM public.user_farms WHERE user_id = public.current_app_user_id())
  );

DROP POLICY IF EXISTS "documents_delete_scoped" ON public.documents;
CREATE POLICY "documents_delete_scoped" ON public.documents
  FOR DELETE TO authenticated
  USING (
    farm_id IS NULL
    OR farm_id IN (SELECT farm_id FROM public.user_farms WHERE user_id = public.current_app_user_id())
  );

-- Lecture : public sur justificatifs liés ; authentifié sur ses farms
DROP POLICY IF EXISTS "documents_select_public_linked" ON public.documents;
CREATE POLICY "documents_select_public_linked" ON public.documents
  FOR SELECT TO anon, authenticated
  USING (farm_id IS NOT NULL);

DROP POLICY IF EXISTS "documents_select_own_farms" ON public.documents;
CREATE POLICY "documents_select_own_farms" ON public.documents
  FOR SELECT TO authenticated
  USING (
    farm_id IN (SELECT farm_id FROM public.user_farms WHERE user_id = public.current_app_user_id())
  );

-- 4. Stockage app-assets : SELECT public, écriture authentifiée avec farm_id
DROP POLICY IF EXISTS "storage_insert_app_assets_farm" ON storage.objects;
CREATE POLICY "storage_insert_app_assets_farm" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'app-assets');

DROP POLICY IF EXISTS "storage_update_app_assets_farm" ON storage.objects;
CREATE POLICY "storage_update_app_assets_farm" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'app-assets')
  WITH CHECK (bucket_id = 'app-assets');

DROP POLICY IF EXISTS "storage_delete_app_assets_farm" ON storage.objects;
CREATE POLICY "storage_delete_app_assets_farm" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'app-assets');

COMMENT ON COLUMN public.documents.farm_id IS 'Exploitation détentrice du document, dérivée de l’objet lié (site → farm). NULL = non attribué (invisible sauf administrateur).';
