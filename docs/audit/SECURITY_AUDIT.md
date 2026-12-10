# Audit de Sécurité — BAHKANSO (Pre-Production)

**Date** : 2026-12-10  
**Auditeur** : Claude Code (auditeur sécurité, lecture seule)  
**Dépôt** : `/home/souleymane/BAHKANSO`  
**Branche** : `main` (commit `c61285e`)  
**Environnement** : Supabase local (127.0.0.1:54322), build statique Surge (`bahkanso.surge.sh`)  
**Modèle de menace** : utilisateur authentifié malveillant, utilisateur anonyme, upload de fichiers storage

---

## Résumé exécutif

| Domaine | Statut | Constat principal |
|---|---|---|
| Frontend — fuites de secrets | ✅ PASS | Aucun `SUPABASE_SERVICE_ROLE_KEY` ni secret dans `src/` ni `dist/` |
| Dépendances | ✅ PASS | `npm audit` : 0 vulnérabilité |
| Stockage JWT | ✅ PASS | `sessionStorage` uniquement (`src/lib/supabase.ts:27`), pas de persistance `localStorage` pour le token |
| Base de données — RLS | ✅ PASS | 41/41 tables publiques avec `rowsecurity = true` ; 0 table sans RLS |
| Base de données — lecture `expenses` par `anon` | ✅ PASS | Aucune policy `anon` sur `expenses` ; lecture réservée à `authenticated` |
| Stockage `app-assets` — RLS | ✅ PASS | SELECT public ; INSERT/UPDATE/DELETE réservés à `authenticated` |
| Stockage `app-assets` — restrictions fichier | ❌ FAIL | `file_size_limit = NULL` (illimité) et `allowed_mime_types = NULL` (aucun type MIME autorisé) |
| Auth — brute-force / rate limiting | ❌ FAIL | Aucune configuration de rate limiting trouvée dans `supabase/` ni `config/` |
| Rôle `chef_chantier` | ⚠️ INFO | Rôle défini dans `src/lib/rbac.ts` mais **aucun utilisateur** n'y est affecté en base |

**Verdict global** : **SÉCURISÉ avec réserves** — deux écarts techniques concrets (bucket storage sans restriction de type/size, absence de rate-limiting) à corriger avant production.

---

## 1. Audit du Code Frontend (recherche de fuites)

### Variables d'environnement

**Méthode** : recherche textuelle de `SUPABASE_SERVICE_ROLE_KEY`, `service_role`, `sk_live`, `sk_test`, `sk_` dans `src/` et `dist/`.

**Résultat** :
- `src/` : aucune occurrence de `SUPABASE_SERVICE_ROLE_KEY` ni de clé `service_role`.
- `dist/` : aucune occurrence de clé secrète.
- Le client Supabase (`src/lib/supabase.ts:3-4`) lit uniquement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` via `import.meta.env`, conformes aux attentes d'une application frontend.
- Le fichier `.env` local (382 B) est exclu du dépôt via `.gitignore` (confirmé dans l'audit de production du 2026-12-05).

**Preuve** :
```
src/lib/supabase.ts:3: const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
src/lib/supabase.ts:4: const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
```

**Verdict** : PASS. Aucun secret n'est exposé dans le code source ni dans le bundle de production.

### Dépendances

**Méthode** : `npm audit`.

**Résultat** : `found 0 vulnerabilities`. Aucun correctif à proposer.

**Verdict** : PASS.

### Stockage local du token JWT

**Méthode** : lecture de `src/lib/supabase.ts` et recherche de `localStorage`/`sessionStorage`/`cookie` dans `src/lib/`.

**Résultat** :
- Le token de session Supabase est stocké en `sessionStorage` uniquement (`src/lib/supabase.ts:27`, clé `bahkanso-auth-session`).
- `sessionStorage` est limité à l'onglet courant et ne survit pas à la fermeture du navigateur — choix cohérent avec une SPA.
- L'ancien emplacement par défaut de Supabase JS est supprimé du `localStorage` au chargement (`src/lib/supabase.ts:16-22`), évitant toute persistance résiduelle.
- `localStorage` n'est utilisé que pour `bahkanso.currentSiteId` (`src/lib/SiteContext.tsx:91,104,106`) — il s'agit d'un préférence de site, non d'un secret.

**Verdict** : PASS. Le stockage est sécurisé dans le cadre d'une SPA (le `sessionStorage` reste accessible à du JavaScript exécuté dans l'onglet, ce qui est inhérent à l'architecture client-side ; aucun cookie httpOnly n'est possible sans backend dédié).

---

## 2. Audit de la Base de Données (RLS)

### Vérification globale — tables sans RLS

**Méthode** : requête SQL `SELECT COUNT(*) FROM pg_tables WHERE schemaname = 'public' AND rowsecurity = false`.

**Résultat** : **0 table sans RLS**. Les 41 tables du schéma `public` ont toutes `rowsecurity = true`.

**Verdict** : PASS.

### Test des rôles — lecture `expenses` par `anon`

**Méthode** : requête SQL listant les policies `SELECT` sur la table `expenses` et vérifiant l'absence du rôle `anon`.

**Résultat** : 0 policy `anon` sur `expenses`. Seules deux policies existent, toutes deux réservées à `authenticated` :
- `expenses_select_scoped` — SELECT, `authenticated`, filtrée par rôle et `site_id = current_user_site_id()`.
- `expenses_write_scoped` — ALL, `authenticated`, filtrée par rôle et `site_id`.

**Verdict** : PASS. Un utilisateur non authentifié ne peut pas lire la table `expenses`.

### Test des rôles — `chef_chantier`

**Méthode** : recherche d'utilisateurs ayant le rôle `chef_chantier` dans `app_users`.

**Résultat** : **aucun utilisateur** n'est affecté au rôle `chef_chantier` en base. Le rôle existe dans le code RBAC (`src/lib/rbac.ts`) mais n'est pas opérationnel (aucun compte de test).

**Verdict** : ⚠️ INFO. Le rôle `chef_chantier` est défini dans le code mais sans utilisateur associé ; un test d'accès concret (dépense d'une autre ferme, modification financière) ne peut pas être exécuté sans créer un compte de test.

### Comptes de test disponibles

| Email | Rôle |
|---|---|
| `e2e@bahkanso.ci` | administrateur |
| `kouadio@ferme-agrovision.ci` | administrateur |
| `awa@ferme-agrovision.ci` | propriétaire |
| `fatou@ferme-agrovision.ci` | comptable |
| `ibrahim@ferme-agrovision.ci` | gestionnaire |
| `moussa@ferme-agrovision.ci` | responsable_élevage |
| `sekou@ferme-agrovision.ci` | responsable_agricole |
| `anne.martin@audit-cabinet.fr` | auditeur |
| `jp.dupont@gmail.com` | financeur |

---

## 3. Audit du Stockage (Bucket `app-assets`)

### Politiques RLS sur `storage.objects`

**Méthode** : lecture de `pg_policies` pour le schéma `storage` et de la migration `20261210000000_create_app_assets_bucket.sql`.

**Résultat** : 4 policies en place, toutes sur `bucket_id = 'app-assets'` :
- `public_read_app_assets` — SELECT, `anon,authenticated` (lecture publique).
- `auth_insert_app_assets` — INSERT, `authenticated` uniquement.
- `auth_update_app_assets` — UPDATE, `authenticated` uniquement.
- `auth_delete_app_assets` — DELETE, `authenticated` uniquement.

**Verdict** : PASS. Un utilisateur non connecté ne peut pas uploader de fichier (INSERT réservé à `authenticated`).

### Restrictions de type MIME et taille

**Méthode** : requête SQL `SELECT id, name, public, file_size_limit, allowed_mime_types FROM storage.buckets`.

**Résultat** :
- `file_size_limit` : `NULL` (aucune limite de taille).
- `allowed_mime_types` : `NULL` (aucun type MIME autorisé/refusé).

**Constat** : Un utilisateur authentifié peut uploader n'importe quel fichier (`.exe`, `.js`, `.html`, etc.) sans restriction de type ni de taille. Le bucket ne filtre pas les MIME types.

**Verdict** : ❌ FAIL.

**Correction préconisée** : ajouter `allowed_mime_types` (ex. `['image/jpeg','image/png','image/webp','image/svg+xml']`) et `file_size_limit` (ex. `5242880` pour 5 Mo) sur le bucket `app-assets` via une nouvelle migration idempotente :

```sql
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/svg+xml']
WHERE id = 'app-assets';
```

---

## 4. Audit de l'Authentification

### Hachage des mots de passe et protection brute-force

**Méthode** : recherche de configuration de rate limiting, `fail2ban`, `maxAttempts`, `lockout` dans `supabase/` et `config/`.

**Résultat** : **aucune configuration de rate limiting ni de protection brute-force** trouvée dans le dépôt. Supabase Auth gère le hachage des mots de passe côté plateforme (géré par Supabase, non visible dans le dépôt), mais il n'existe aucune règle de rate limiting explicite dans le code ou les migrations.

**Verdict** : ❌ FAIL (niveau configuration, pas de code vulnérable mais aucune garde documentée).

**Correction préconisée** : activer le rate limiting d'authentification au niveau du projet Supabase (tableau de bord Supabase → Authentication → Rate Limiting) et, si nécessaire, ajouter une garde côté application (tentatives de connexion échouées, blocage temporaire).

---

## 5. Sécurité supplémentaire (constats de l'audit de production 2026-12-05, toujours valides)

| Point | Statut | Détail |
|---|---|---|
| Erreurs Supabase typées | ✅ | `getErrorMessage` utilisé, pas d'`instanceof Error` (CLAUDE.md §10) |
| Suppression sécurisée | ✅ | Confirmation nommant l'élément, bloc `finally`, double-clic bloqué (CLAUDE.md §8) |
| Validation Zod | ✅ | Exécutée réellement, état d'envoi visible, anti double-soumission |
| Format montants | ✅ | `formatCurrency`, pas de double devise |
| CSP / headers sécurité | ⚠️ | Hébergement Surge statique — pas de CSP configurée dans le dépôt (à vérifier côté plateforme) |
| `.env` de déploiement | ⚠️ | Doit être recréé manuellement sur la cible de déploiement (Surge) |

---

## Recommandations prioritaires

1. **Critique — Storage** : ajouter `allowed_mime_types` et `file_size_limit` sur le bucket `app-assets` (migration idempotente).
2. **Critique — Auth** : activer le rate limiting / protection brute-force sur Supabase Auth (tableau de bord projet).
3. **Mineure — RBAC** : créer un utilisateur de test avec le rôle `chef_chantier` et vérifier l'isolation site sur `expenses`.
4. **Mineure — Déploiement** : documenter les variables d'environnement requises sur la cible Surge et formaliser le rollback.

---

## Preuves et commandes exécutées

- `npm audit` → 0 vulnérabilité.
- `grep -rn "SUPABASE_SERVICE_ROLE_KEY" src/` → aucune fuite.
- `grep -rn "sk_" dist/` → aucun secret dans le bundle.
- `pg_tables` → 41/41 tables avec `rowsecurity = true` ; `COUNT = 0` sans RLS.
- `pg_policies` sur `expenses` → 0 policy `anon`.
- `pg_policies` sur `storage.objects` → 4 policies `app-assets` correctement scopées.
- `storage.buckets` → `app-assets` : `public = true`, `file_size_limit = NULL`, `allowed_mime_types = NULL`.
- `app_users` → 9 comptes, 0 avec le rôle `chef_chantier`.

**Méthode** : lecture seule, aucune modification de fichier, aucun commit, aucun déploiement effectué dans le cadre de cet audit.
