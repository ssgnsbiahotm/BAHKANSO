# BAHKANSO — Certification Finale de Préproduction

Date : 2026-12-01
Statut : **GO SOUS RÉSERVES**
Auteur : Audit préproduction (lecture seule)

---

## 1. Résumé exécutif

La version publiée sur `origin/main` (HEAD `3fed430`) passe les contrôles de qualité technique
(typecheck, build, tests unitaires, lint sans erreur). Cependant, les tests d'intégration RLS
ne peuvent pas être exécutés en raison d'une variable d'environnement manquante
(`SUPABASE_SERVICE_ROLE_KEY` non définie dans l'environnement de test). De plus, une incohérence
a été identifiée entre le RBAC frontend et les politiques RLS backend pour le rôle
`responsable_chantier` sur la table `expenses`, et une clause `current_user_site_id() IS NULL`
octroie un accès global sur plusieurs tables sensibles.

Le code est prêt sur `main`, mais le déploiement en production ne devrait pas être autorisé
tandis que ces points restent non résolus.

---

## 2. État Git et commits publiés

| Élément | Valeur |
|---------|--------|
| Branche courante | `main` |
| HEAD local | `3fed430` |
| HEAD `origin/main` | `3fed430` |
| Synchronisation | ✅ Synchronisé |
| Working tree | Propre (aucune modification non committée) |

### Commits publiés par lot

| Lot | Commit | Description | Statut |
|-----|--------|-------------|--------|
| A1 | `73a2177` | RBAC - état du projet après correctif administrateur (A-07) | Publié |
| A2 | `f444779` | Réconciliation CONTEXT.md - RBAC A-07 + RLS-01 diagnostic | Publié |
| B | `999050b` | Socle FormPrimitives - FormField, tests et components.css | Publié |
| C | `f9bc1d7` | Migration des 5 champs `.form-input` vers FormPrimitives (SettingsPage) | Publié |
| Sidebar overlay | `3fed430` | Overlay mobile opaque et fond sidebar `bg-[var(--bg-surface)]` | Publié |

Aucune divergence non expliquée n'a été détectée entre local et distant.

---

## 3. Validation RBAC

Le fichier `src/lib/rbac.ts` définit une matrice de permissions complète et structurée.

### Vérification des trois rôles demandés

| Rôle | Module finance | Module ventes | Accès opérationnel | Conforme à l'exigence |
|------|---------------|---------------|-------------------|----------------------|
| `chef_chantier` | read: false, write: false | read: false, write: false | projects, inventory, suppliers, media, monitoring, surveillance | ✅ Oui |
| `responsable_chantier` | read: true, write: false | read: false, write: false | projects (read/write), inventory, suppliers, media, monitoring, surveillance | ✅ Oui |
| `comptable` | read: true, write: false | read: false, write: false | Tous modules en lecture seule | ✅ Oui |

### Composants de contrôle frontend

- `src/routes/authGuard.tsx` : `RequireAuth`, `RequireModule`, `RequireRole` protègent les routes
- `src/lib/SiteContext.tsx` : détection des rôles administrateur/propriétaire
- `src/hooks/useDashboardScope.ts` : scoping par site

### Incohérence détectée

Le rôle `responsable_chantier` a `finance.read: true` dans le RBAC frontend, mais **n'est pas inclus**
dans la liste des rôles autorisés en SELECT sur la table `expenses` (migration 010). Les 8 rôles autorisés
sont : administrateur, propriétaire, financeur, gestionnaire, comptable, responsable_agricole,
responsable_élevage, auditeur. Le `responsable_chantier` en est absent.

**Risque :** un utilisateur `responsable_chantier` verrait le module finance dans l'UI frontend mais
se verrait refuser l'accès aux données `expenses` par RLS backend.

---

## 4. Validation RLS

### Tables examinées

| Table | Migration source | Type de policy | Cloisonnement par site |
|-------|-----------------|----------------|------------------------|
| `expenses` | 010 | Role-based uniquement | ❌ Non |
| `sales` | 019 (durci) | Role-based + site_id | ✅ Oui |
| `sale_items` | 019 (durci) | Role-based + site_id | ✅ Oui |
| `customers` | 019 (durci) | Role-based + site_id | ✅ Oui |
| `sites` | 019 (durci) | Role-based + site_id | ✅ Oui |
| `funding_allocations` | 019 (durci) | Role-based + site_id | ✅ Oui |

### RLS sur `expenses` (migration 010)

La table `expenses` utilise uniquement des policies basées sur les rôles, sans cloisonnement
par `site_id`. Les rôles `chef_chantier` et `responsable_chantier` ne figurent pas dans la liste
des rôles autorisés en SELECT.

### Clause `current_user_site_id() IS NULL` (migration 019)

Sur les tables `sites`, `funding_allocations`, `customers`, `sales`, `sale_items`, la clause
`OR current_user_site_id() IS NULL` octroie un accès global à tous les enregistrements lorsque
l'utilisateur n'a pas de site_id assigné. Cette clause est documentée comme "accès global (admin)"
mais s'applique à **tout utilisateur dont le site_id est NULL**, pas uniquement aux administrateurs.

**Risque :** un utilisateur authentifié sans site_id assigné contiendrait le cloisonnement par site
et pourrait accéder à des données d'autres sites.

### Absence de `site_id IS NULL` comme contournement

Aucune policy n'utilise `site_id IS NULL` comme condition d'accès directe. Le cloisonnement
s'effectue via `current_user_site_id()` ou via la liste des rôles.

### Cohérence RBAC ↔ RLS

Incohérence identifiée pour `responsable_chantier` sur `expenses` (décrite ci-dessus).

### Migrations

25 migrations présentes dans `supabase/migrations/`, de `001_core_tables.sql` à
`022_gestion_site_id_rls.sql`. Migration 022 est la plus récente et ajoute le `site_id` sur
`fundings`, `transactions`, `documents` avec des policies RLS strictes.

---

## 5. Configuration de production

### Variables d'environnement

| Fichier | Contenu | SUPABASE_SERVICE_ROLE_KEY |
|---------|---------|---------------------------|
| `.env.example` | Template local (URL localhost) | Non (exemple) |
| `.env.local` | Configuration locale de développement | Non |
| `.env` | Configuration production (URL Supabase distant) | ✅ Présente |

### Analyse

Le fichier `.env` contient `SUPABASE_SERVICE_ROLE_KEY` et l'URL de production
`https://dnyohupgyorjmuvbyhqk.supabase.co`. Cette clé est une clé secrète serveur qui **ne doit
jamais être exposée côté frontend**.

Le fichier `.env.local` (utilisé pour le développement local) ne contient pas
`SUPABASE_SERVICE_ROLE_KEY`, ce qui explique le blocage des tests d'intégration.

**Risque :** si `.env` est déployé tel quel en production, la clé de service serait présente dans
l'environnement de build. Elle doit être injectée via les secrets du plateforme de déploiement, non
via un fichier committé.

---

## 6. État des migrations

| Élément | État |
|---------|------|
| Nombre de migrations | 25 |
| Migration la plus récente | `022_gestion_site_id_rls.sql` |
| Migrations non appliquées | Non vérifiables (pas d'accès à la base distante) |
| Ordre des migrations | Chronologique, cohérent |
| Rollback disponible | `015_fix_recursion_current_user_has_role.sql`, `surveillance_events_rollback.sql` |

Aucune documentation de procédure de restauration ou de retour arrière après déploiement n'a été
trouvée dans le dépôt.

---

## 7. Sauvegarde et restauration

Aucune procédure de sauvegarde, restauration ou retour arrière n'a été documentée dans le dépôt.
Aucun script de migration défectueuse n'a été identifié.

---

## 8. Résultats des tests

| Type de test | Résultat | Détails |
|-------------|----------|---------|
| TypeScript (`npm run typecheck`) | ✅ PASS | `tsc --noEmit` exit 0 |
| Build (`npm run build`) | ✅ PASS | Construit en 3.63s, 79 entrées PWA |
| Lint (`npm run lint`) | ⚠️ 23 avertissements | 0 erreurs, 23 warnings (préexistants) |
| Tests unitaires (`npm run test`) | ✅ 165 passés / 0 échoués | Tous les tests unitaires réussis |
| Tests d'intégration (`npm run test:integration`) | ❌ Bloqués | `SUPABASE_SERVICE_ROLE_KEY` non défini dans l'environnement de test |
| Tests RLS | ❌ Non exécutés | Dépendent des tests d'intégration |

### Blocage des tests d'intégration

Le fichier `tests/integration/setup.mjs` exige `SUPABASE_SERVICE_ROLE_KEY` pour initialiser un
client admin Supabase. Cette clé est utilisée pour :
1. Créer des utilisateurs de test via `auth.admin.createUser`
2. Insérer des enregistrements dans `app_users`
3. Nettoyer l'environnement entre les tests

Elle n'est **pas** utilisée de manière inappropriée dans les tests d'autorisation : les tests
d'utilisateurs authentifiés utilisent la clé `SUPABASE_ANON_KEY` avec un token JWT obtenu via
`signInWithPassword`. La clé de service sert uniquement à l'administration de l'environnement de test.

**Cependant**, sans cette clé, les tests RLS ne peuvent pas être exécutés, et les politiques RLS
ne peuvent pas être validées par des tests avec de véritables utilisateurs authentifiés.

---

## 9. Risques résiduels

| # | Risque | Gravité | Description |
|---|--------|---------|-------------|
| R1 | Clause `current_user_site_id() IS NULL` | Élevée | Accès global aux données pour tout utilisateur sans site_id |
| R2 | Incohérence RBAC/RLS `responsable_chantier` → `expenses` | Moyenne | Frontend autorise la lecture finance, RLS la bloque |
| R3 | Tests RLS non exécutables | Élevée | `SUPABASE_SERVICE_ROLE_KEY` manquant en environnement de test |
| R4 | Aucune procédure de sauvegarde/restauration | Moyenne | Pas de documentation de rollback en cas de déploiement défectueux |
| R5 | Clé de service dans `.env` | Moyenne | Risque d'exposition si le fichier est déployé en production |

---

## 10. Conditions bloquantes

1. **Tests d'intégration RLS non exécutables** : la clé `SUPABASE_SERVICE_ROLE_KEY` doit être configurée dans l'environnement de test pour valider les politiques RLS avec de véritables utilisateurs.
2. **Incohérence RBAC/RLS** : le rôle `responsable_chantier` doit être ajouté à la liste des rôles SELECT sur `expenses` (ou le RBAC frontend doit être aligné pour retirer `finance.read: true`).
3. **Clause d'accès global** : la clause `current_user_site_id() IS NULL` doit être révisée pour limiter l'accès global aux seuls rôles administrateur/propriétaire.

---

## 11. Verdict final

### **GO SOUS RÉSERVES**

Le code publié sur `origin/main` (HEAD `3fed430`) passe les contrôles de qualité technique
(typecheck, build, tests unitaires, lint sans erreur). Le RBAC frontend est cohérent pour les trois
rôles demandés. Les migrations RLS sont en place et durcies sur les tables critiques.

Cependant, les tests d'intégration RLS ne peuvent pas être exécutés en raison d'une variable
d'environnement manquante, et une incohérence entre le RBAC frontend et les politiques RLS backend
a été identifiée pour le rôle `responsable_chantier` sur la table `expenses`. De plus, la clause
`current_user_site_id() IS NULL` octroie un accès global potentiellement trop large.

**Conditions préalables au déploiement en production :**
1. Configurer `SUPABASE_SERVICE_ROLE_KEY` dans l'environnement de test et exécuter les tests d'intégration RLS.
2. Aligner le RBAC frontend et les politiques RLS pour le rôle `responsable_chantier` sur `expenses`.
3. Réviser la clause `current_user_site_id() IS NULL` pour limiter l'accès global.
4. Injecter `SUPABASE_SERVICE_ROLE_KEY` via les secrets de la plateforme de déploiement (pas via un fichier committé).

**L'autorisation de déploiement en production reste à donner explicitement après résolution de ces points.**

---

*Rapport généré le 2026-12-01 à partir d'un audit en lecture seule du dépôt `/home/souleymane/BAHKANSO`. Aucun fichier n'a été modifié, aucun commit n'a été créé, aucun déploiement n'a été effectué.*
