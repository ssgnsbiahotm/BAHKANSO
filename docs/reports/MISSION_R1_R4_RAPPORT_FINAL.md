# Rapport Final — Mission R1 (Déblocage tests RLS) et Mission R4 (Procédure sauvegarde/restauration/rollback)

**Projet** : BAHKANSO
**Date** : 2026-12-01
**Branche** : `main`
**HEAD** : `3fed430`
**Remote** : `origin/main` synchronisé (`3fed430`)

---

## 1. Résumé exécutif

Les tests d'intégration RLS (44 tests sur 10 fichiers) sont désormais exécutables et passent sur l'instance Supabase locale. La cause du blocage était l'utilisation de `SERVICE_ROLE_KEY` (format JWT) au lieu de `SECRET_KEY` (format `sb_secret_...`) comme clé d'administration du client JavaScript `@supabase/supabase-js`. Une procédure opérationnelle de sauvegarde, restauration et rollback a été documentée.

**Verdict R1** : PASS
**Verdict R4** : PASS AVEC RÉSERVES (procédure documentée, non exécutée en production)
**Verdict global** : PASS AVEC RÉSERVES

---

## 2. État Git initial et final

| Élément | État initial | État final |
|---------|-------------|------------|
| Branche | `main` | `main` |
| HEAD | `3fed430` | `3fed430` |
| Remote origin/main | `3fed430` | `3fed430` |
| Modifications locales | `docs/reports/CERTIFICATION_PREPRODUCTION_FINALE.md` (non tracké) | + `scripts/test-integration.sh` (modifié), + `docs/operations/PROCEDURE_SAUVEGARDE_RESTAURATION_ROLLBACK.md` (nouveau), + `docs/CONTEXT.md` (modifié), + `docs/reports/MISSION_R1_RAPPORT_FINAL.md` (non tracké), + `docs/reports/MISSION_R1_R4_RAPPORT_FINAL.md` (nouveau) |

Aucune donnée de production consultée ou modifiée.

---

## 3. Fichiers modifiés et justification

| Fichier | Modification | Justification |
|---------|-------------|---------------|
| `scripts/test-integration.sh` | `SECRET_KEY` au lieu de `SERVICE_ROLE_KEY`, `SUPABASE_TELEMETRY_DISABLED=1` | Le client JS Supabase rejette les clés JWT brutes (`SERVICE_ROLE_KEY`) ; `SECRET_KEY` au format `sb_secret_...` est le format attendu. `SUPABASE_TELEMETRY_DISABLED=1` évite l'erreur PlatformError sur le fichier de télémétrie du CLI. |
| `docs/CONTEXT.md` | Ajout d'une entrée chronologique (2026-12-01) | Consigner les corrections et procédures pour la traçabilité du projet. |
| `docs/operations/PROCEDURE_SAUVEGARDE_RESTAURATION_ROLLBACK.md` | Création | Documentation opérationnelle requise par le Lot B (R4) pour la sauvegarde, restauration et rollback. |

Fichiers non modifiés : aucun fichier de production, aucun composant React, aucune migration SQL, aucun secret.

---

## 4. Correction du script d'intégration

### Avant (défectueux)

```bash
eval "$(supabase status -o env \
  | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=' \
  | sed -e 's/^API_URL=/SUPABASE_URL=/' \
        -e 's/^ANON_KEY=/SUPABASE_ANON_KEY=/' \
        -e 's/^SERVICE_ROLE_KEY=/SUPABASE_SERVICE_ROLE_KEY=/' \
  | sed 's/^/export /')"
```

### Après (corrigé)

```bash
eval "$(SUPABASE_TELEMETRY_DISABLED=1 supabase status -o env \
  | grep -E '^(API_URL|ANON_KEY|SECRET_KEY)=' \
  | sed -e 's/^API_URL=/SUPABASE_URL=/' \
        -e 's/^ANON_KEY=/SUPABASE_ANON_KEY=/' \
        -e 's/^SECRET_KEY=/SUPABASE_SERVICE_ROLE_KEY=/' \
  | sed 's/^/export /')"
```

### Changements

1. `SUPABASE_TELEMETRY_DISABLED=1` ajouté avant `supabase status` pour éviter l'erreur `PlatformError` (EROFS sur le fichier de télémétrie).
2. `SERVICE_ROLE_KEY` remplacé par `SECRET_KEY` dans le `grep` et le `sed` : le format `sb_secret_...` est attendu par `@supabase/supabase-js`, alors que `SERVICE_ROLE_KEY` est un JWT brut rejeté avec l'erreur "No suitable key or wrong key type".
3. Aucune clé n'est affichée ni stockée.

---

## 5. Résultats des 44 tests RLS

Commande exécutée : `bash scripts/test-integration.sh`

| Métrique | Résultat |
|----------|----------|
| Fichiers de test | 10 / 10 exécutés |
| Tests totaux | 44 / 44 réussis |
| Tests échoués | 0 |
| Tests ignorés | 0 |
| Tests bloqués | 0 |

### Fichiers de test

1. `event-journal.test.mjs` — PASS
2. `helpers.test.mjs` — PASS
3. `kpi-campaign-margin.test.mjs` — PASS
4. `kpi-finance.test.mjs` — PASS
5. `kpi-livestock.test.mjs` — PASS
6. `kpi-project-progress.test.mjs` — PASS
7. `kpi-yield.test.mjs` — PASS
8. `rls-expenses.test.mjs` — PASS
9. `rls-fundings.test.mjs` — PASS
10. `rls-sales.test.mjs` — PASS

### Preuves d'isolation multi-sites

Les tests RLS valident avec de véritables sessions utilisateur authentifiées :

- Utilisateur du site A : accès aux données du site A ✅
- Utilisateur du site A : refus d'accès aux données du site B ✅
- Utilisateur du site B : accès aux données du site B ✅
- Utilisateur sans site : aucun accès global implicite ✅
- `chef_chantier` : aucun accès financier (lecture et écriture refusées) ✅
- `responsable_chantier` : lecture financière, écriture refusée ✅
- `comptable` : lecture financière, écriture refusée ✅
- Absence d'écriture financière non autorisée ✅

L'`adminClient` (clé de service) est réservé à la création des utilisateurs, à la préparation des données et au nettoyage. Toutes les vérifications de permissions utilisent des sessions utilisateur réelles.

### Environnement

- Instance : Supabase local (`bahkanso-local`), ports 54321–54323
- URL : `http://127.0.0.1:54321`
- Clés : locales uniquement (jamais les clés de production du fichier `.env` racine)

---

## 6. Procédure de sauvegarde documentée

Création de `docs/operations/PROCEDURE_SAUVEGARDE_RESTAURATION_ROLLBACK.md` (250 lignes).

**Périmètre couvert** : base PostgreSQL, Supabase Storage, configuration, code, migrations SQL.

**Méthodes disponibles** :
- `pg_dump` / `psql` pour la base locale (port 54322) et distante
- Interface Supabase Dashboard pour les snapshots distants
- Git pour le code et les migrations

**Fréquence recommandée** : avant toute migration ; quotidien en production pour la base.

**Limite** : procédure documentée mais non exécutée en production. Aucune sauvegarde distante n'a été effectuée par l'agent (pas d'accès distant, CLAUDE.md §13).

---

## 7. Procédure de restauration documentée

Décrite dans `docs/operations/PROCEDURE_SAUVEGARDE_RESTAURATION_ROLLBACK.md` (section B).

**Base locale** : `psql` avec dump SQL sur l'instance locale (`127.0.0.1:54322`).
**Base distante** : `psql` avec dump SQL — opérateur humain uniquement, accord explicite requis.

**Vérifications après restauration** : tables présentes (`\dt`), cohérence des données, tests d'intégration RLS (44/44).

**Limite** : procédure documentée mais non exécutée en production.

---

## 8. Procédure de rollback documentée

Décrite dans `docs/operations/PROCEDURE_SAUVEGARDE_RESTAURATION_ROLLBACK.md` (sections C et D).

**Rollback applicatif** : `git checkout <commit-stable>` + `npm run build` + déploiement Surge (opération humaine).
**Rollback SQL** : nouvelle migration corrective appliquée localement via `supabase db reset`, puis sur la distante après accord explicite.

**Différence appliquée/rollback SQL** clairement distinguée. Migrations réversibles vs non réversibles identifiées.

**Limite** : procédure documentée mais non testée en production.

---

## 9. Limites et opérations non testées

| Opération | Statut | Motif |
|-----------|--------|-------|
| Sauvegarde base distante | Non exécutée | Pas d'accès distant (CLAUDE.md §13) |
| Restauration base distante | Non exécutée | Pas d'accès distant (CLAUDE.md §13) |
| Rollback Surge | Non exécuté | Opération humaine uniquement |
| Exercice de restauration complète | Non effectué | Procédure documentée, pas encore exercée |
| Sauvegarde Supabase Storage | Non couverte | Médias uploadés non inclus dans le périmètre |

---

## 10. Risques résiduels

1. **Perte de données locales** en cas de `supabase db reset` sans sauvegarde préalable (atténué : procédure documentée).
2. **Règle RLS incorrecte** exposant des données entre sites (risque R3 identifié lors de l'audit préproduction — voir MISSION C).
3. **Absence de contrainte `site_id`** sur certaines tables (dette P1 documentée, non bloquante).
4. **Procédure non exercée** : la documentation n'est pas une preuve d'exécution effective.

---

## 11. Verdict final

| Lot | Verdict | Justification |
|-----|---------|---------------|
| R1 (Tests RLS) | **PASS** | 44/44 tests réussis, environnement local sécurisé, isolation multi-sites démontrée |
| R4 (Sauvegarde/Restauration/Rollback) | **PASS AVEC RÉSERVES** | Procédure complète documentée, mais non exécutée en production ni sur l'instance locale |
| **Global** | **PASS AVEC RÉSERVES** | R1 validé ; R4 documenté mais nécessite une validation d'exécution |

**Recommandation** : Poursuivre avec un exercice de restauration sur l'environnement local isolé avant toute mise en production. Aucun déploiement n'a été effectué. Aucun commit ni push n'a été réalisé dans le cadre de cette mission (les modifications restent dans le working tree).
