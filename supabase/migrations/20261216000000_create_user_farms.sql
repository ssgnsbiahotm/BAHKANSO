-- ============================================================================
-- user_farms : rattachement utilisateur ↔ exploitation (source de vérité)
-- Relation N:N entre app_users (via auth_id) et farms.
-- Pas de app_users.farm_id en parallèle (D3).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.user_farms (
  user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  farm_id uuid NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, farm_id)
);

ALTER TABLE public.user_farms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_farms_select_owner" ON public.user_farms;
CREATE POLICY "user_farms_select_owner" ON public.user_farms
  FOR SELECT TO authenticated
  USING (user_id = public.current_app_user_id());

DROP POLICY IF EXISTS "user_farms_insert_admin" ON public.user_farms;
CREATE POLICY "user_farms_insert_admin" ON public.user_farms
  FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'administrateur');

DROP POLICY IF EXISTS "user_farms_delete_admin" ON public.user_farms;
CREATE POLICY "user_farms_delete_admin" ON public.user_farms
  FOR DELETE TO authenticated
  USING (public.current_user_role() = 'administrateur');

-- Backfill : rattache chaque utilisateur à la farm de son site (app_users.site_id → sites.farm_id)
INSERT INTO public.user_farms (user_id, farm_id)
SELECT au.id, s.farm_id
FROM public.app_users au
JOIN public.sites s ON s.id = au.site_id
WHERE s.farm_id IS NOT NULL
ON CONFLICT (user_id, farm_id) DO NOTHING;

COMMENT ON TABLE public.user_farms IS 'Rattachement utilisateur → exploitation(s). Source de vérité du périmètre farm.';
