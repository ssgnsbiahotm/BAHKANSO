-- Aligne le schéma local de la table expenses sur le schéma distant (production).
-- Ajoute les colonnes label, payment_method_detail, payment_reference absentes
-- localement mais utilisées par ExpensesTab.tsx (schéma Zod et écriture Supabase).
-- Idempotente : chaque ajout est gardé par IF NOT EXISTS.
-- Rollback (en commentaire) : supprimer ces colonnes si un retour arrière est nécessaire.

ALTER TABLE "public"."expenses"
  ADD COLUMN IF NOT EXISTS "label" text;

ALTER TABLE "public"."expenses"
  ADD COLUMN IF NOT EXISTS "payment_method_detail" text;

ALTER TABLE "public"."expenses"
  ADD COLUMN IF NOT EXISTS "payment_reference" text;
