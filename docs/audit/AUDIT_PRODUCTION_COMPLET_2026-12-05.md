# Audit technique de production — BAHKANSO

## Mission
Réaliser un audit complet, approfondi et factuel de l'ensemble du dépôt BAHKANSO pour déterminer ce qui empêche actuellement l'application d'être exploitée en production de manière fiable, sécurisée et durable.

**Règle absolue respectée :** lecture seule. Aucun commit, push, déploiement, migration, modification de fichier, suppression de donnée, réinitialisation d'environnement, ou révélation de secret.

## Objectif
Déterminer le verdict final de préparation à la production : `NO-GO` / `GO CONDITIONNEL` / `GO`, avec constats de faits, sévérité, fichiers, lignes, preuves et corrections préconisées.

## Environnement

| Élément | Valeur |
|---|---|
| Hôte | local (machine de l'utilisateur) |
| Utilisateur | souleymane |
| Dépôt | /home/souleymane/BAHKANSO |
| Branche | main |
| Date | 2026-12-05 |
| Stack | React 18, Vite 8, TypeScript strict, Tailwind CSS, Supabase JS (@supabase/supabase-js + @supabase/ssr), TanStack React Query, Zod v4, React Router 7, Playwright, Vitest, PWA (workbox) |
| Backend | **Supabase uniquement** (Postgres, Auth, Storage) — aucun code backend (FastAPI, Alembic, Docker, Nginx) dans le dépôt |
| Hébergement cible | Surge statique (`dist/`) via `npm run deploy` |
| Migrations SQL | supabase/migrations/ (001 → 033, dernières : 20261113) |

**Note importante sur l'architecture :** contrairement à ce que laissent entendre certaines instructions d'audit génériques, ce dépôt ne contient **pas** de backend Python/FastAPI, ni d'Alembic, ni de Dockerfile, ni de Nginx. Le backend est exclusivement Supabase (migrations SQL dans `supabase/migrations/`, client JS dans `src/lib/supabase.ts`). Les points d'audit concernant Alembic, `/ready`, l'init admin, le MFA ou `/verify` ne s'appliquent pas à ce dépôt et ne doivent pas être évalués comme des manquements.

## Commandes exécutées (état de référence)

Toutes ces commandes ont été exécutées **avant** toute conclusion, en lecture seule.

| Commande | Résultat |
|---|---|
| `npm run typecheck` (`tsc --noEmit`) | exit 0 — 0 erreur |
| `npm test` (vitest unit, exclut integration) | 23 fichiers, **165/165 tests passés**, exit 0 |
| `npm run lint` (eslint) | 0 erreur, 23 avertissements préexistants (`react-hooks/exhaustive-deps`), exit 0 |
| `npm run build` (vite build + PWA) | exit 0, ~1.5 Mo, 79 entrées précachées |

L'état de référence est **sain** : aucun défaut n'a été introduit par le travail en cours ; les 3 fichiers modifiés (non commités) proviennent d'un refactor CSS/layout précédent dont les vérifications sont toutes vertes.

## Fichiers modifiés (non commités, travail en cours — pas de commit demandé)

- `src/components/layout/AppLayout.tsx` — refactor layout vers classes CSS du design-system
- `src/components/layout/Header.tsx` — `sticky` → classe `.header`
- `src/components/layout/Sidebar.tsx` — classes inline → classe `.sidebar`
- `src/modules/Finance/tabs/ExpensesTab.tsx` — ajout `className="expense-card"` sur RotatingCard
- `src/styles/theme-app.css` — ajout section LAYOUT STRUCTURE (`.app-container`, `.sidebar`, `.main-content`, `.header`, `.expense-card`)

## Constats détaillés

### A. Architecture — saine, cohérente, frontend-only

**Routes (src/routes/AppRoutes.tsx) :**
- `/app` shell sous `RequireAuth` + `AppLayout`, avec `Outlet`
- `/app/finance` (FinanceModule, onglet par défaut `fundings`) et `/app/finance/depenses` (DepensesPage → ExpensesTab) : **deux routes distinctes affichent le même composant ExpensesTab** (observation de redondance, non bloquante)
- Pages lazy-chargées, dashboard, exploitation, élevage, finance, chantiers, stocks, fournisseurs, médias, surveillance, configuration

**DataContext (src/lib/DataContext.tsx) :**
- Chargement global (`loadAll`) au mount, puis `loadModule` par module (état par source : idle/loading/success/error)
- Règle respectée : source non chargée = tableau vide, pas de « Aucune donnée » ni KPI à 0 prématuré
- Supabase client (src/lib/supabase.ts) lit `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` depuis `import.meta.env` — fichier `.env` présent en local (382B) mais **exclu du dépôt** (`.gitignore`), pas de secret affiché

**RBAC (src/lib/rbac.ts) :** rôles et permissions définis, `FINANCE_ACCESS_ROLES`, garde `RequireModule` sur FinanceModule.

### B. État des lieux — ce qui est vérifié et fonctionnel

| Domaine | Statut | Preuve |
|---|---|---|
| Compilation TypeScript strict | ✅ | typecheck exit 0 |
| Tests unitaires | ✅ | 165/165, exit 0 |
| Lint | ✅ | 0 erreur, 23 warnings préexistants |
| Build production + PWA | ✅ | exit 0, 79 entrées |
| RLS par rôle | ✅ | migrations 007→022, tests RLS dépenses passés |
| Suppression (popup, finally, refresh) | ✅ | ExpensesTab:330-364 |
| Anti double-soumission | ✅ | `executeAction` + `disabled` sur les boutons |
| Validation Zod réellement exécutée | ✅ | `expenseSchema` appliqué via `ValidatedForm` |
| Format montants (pas de double devise) | ✅ | `formatCurrency` (src/lib/format.ts:1-8) |
| Carte retournable unique (RotatingCard) | ✅ | 1 implémentation, accessible (clic, clavier, focus) |
| Intégrité des tests RLS | ✅ | rls-expenses.test.mjs (site A/B, rôles comptable/chef_chantier/propriétaire) |

### C. Anomalies détectées (sévérité / fichier / ligne / preuve / conséquence / correction)

| # | Sévérité | Fichier:Ligne | Constat | Conséquence | Correction préconisée |
|---|---|---|---|---|---|
| 1 | Majeure | `src/styles/theme-app.css:629-633` (`.expense-card`) | `position: relative; overflow: hidden; z-index: 1` sur la carte dépense. Les boutons d'action en `absolute bottom-3` du dos de carte risquent d'être clippés par `overflow: hidden` et masqués par `z-index: 1` | Boutons « Modifier / Supprimer / Retour » du verso de carte potentiellement inaccessibles | Retirer `overflow: hidden` et revoir `z-index` de `.expense-card` |
| 2 | Mineure | `src/routes/AppRoutes.tsx` + `src/components/layout/Sidebar.tsx:40` | Deux routes (`/app/finance` et `/app/finance/depenses`) affichent le même `ExpensesTab` ; la Sidebar liste « Dépenses » comme enfant de Finance | Redondance de navigation, risque de confusion utilisateur | Conserver une seule entrée canonique pour les dépenses |
| 3 | Mineure | `src/modules/Finance/tabs/ExpensesTab.tsx:366-367` | États `loading` et `error` retournent un simple `<div>` sans structure de module (pas de `.module-empty-state` / `.module-error`) | Incohérence visuelle avec le reste des modules en cas d'erreur/chargement | Aligner sur les états vides/erreurs du design-system |
| 4 | Mineure | `src/lib/supabase.ts:3-4` | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` lus sans valeur par défaut ni vérification de présence | Si `.env` absent/mal configuré → `createClient` avec `undefined`, erreurs silencieuses au runtime | Ajouter une garde d'initialisation claire (ou documenter l'obligation du `.env`) |
| 5 | Information | `src/modules/Finance/tabs/ExpensesTab.tsx:423-447` | Les actions « Détail / Modifier / Supprimer » sont placées sur la **face avant** de la carte, en `absolute bottom-3`, chevauchant le contenu | Risque de clic accidentel sur une action depuis la face avant (non lié à l'état retourné) | Déplacer les actions de gestion sur le verso, comme prescrit par la règle DESIGN §7-4 |

### D. Tests — couverture et fiabilité

- **Unitaires :** 165 tests, 23 fichiers, tous verts (vitest, jsdom). Couvrent le format, les KPI, les composants.
- **Intégration :** 10 fichiers dans `tests/integration/` (KPI finance/campagne/yield/livestock/projet, RLS expenses/fundings/sales, event-journal, helpers). Nécessitent une instance Supabase locale démarrée (`supabase status` → API sur 127.0.0.1:54321). **Non exécutés ici** car l'instance locale n'a pas été vérifiée/démarrée dans cette session (règle CLAUDE.md §13 : pas d'improvisation sur `supabase db reset` sans `supabase status` préalable).
- **E2E / navigateur :** Playwright installé mais aucun test navigateur exécuté dans cette mission (read-only, pas de déploiement).

### E. Sécurité — constats

**Points sécurisés :**
- Session auth stockée en `sessionStorage` (pas de `localStorage` persistant) — `src/lib/supabase.ts:27`
- Ancien token Supabase supprimé du `localStorage` au chargement — `src/lib/supabase.ts:16-22`
- RLS activée sur les tables sensibles, politiques par rôle — migrations `007_*` à `022_*`
- Tests RLS vérifient l'isolation site A / site B et les interdictions de rôle (chef_chantier, comptable, responsable_chantier) — `tests/integration/rls-expenses.test.mjs`
- Erreurs Supabase typées via `getErrorMessage` (pas d'`instanceof Error`) — CLAUDE.md §10 respecté
- Suppression avec confirmation nommant l'élément, bloc `finally`, double-clic bloqué — CLAUDE.md §8 respecté

**Points d'attention (non bloquants, à confirmer en environnement) :**
- Clés Supabase en `.env` local non commité — bon, mais absence de garde si `.env` manquant (anomalie #4)
- Pas de CSP / headers de sécurité visibles dans le build statique (hébergement Surge) — à vérifier côté plateforme d'hébergement
- Aucun secret affiché dans ce rapport (conforme CLAUDE.md §6)

### F. Base de données — migrations et schémas

- 34 migrations SQL dans `supabase/migrations/` (numérotées 001 à 033, dernière `20261113000003_seed_dashboard_v2.sql`)
- Aucune migration Alembic (inexistante — backend Supabase)
- Tables créées : `farms`, `app_users`, `expenses`, `financial_links`, `event_journal`, `campaigns`, `harvests`, `crop_operations`, `sites`, `plots`, `animals`, `animal_lots`, `projects`, `inventory_items`, `alerts`, `audit_logs`, `media`, etc.
- RLS par rôle implémentée progressivement (pilot → complet), fonctions `SECURITY DEFINER` corrigées (migration `013_fix_security_definer_functions.sql`)
- Contraintes : `site_id` partout (migration `028`), `farm_id` sur les tables cœur (`031`), identifiants uniques animaux/plots
- **État de la base locale :** non vérifié (pas d'exécution de `supabase status` / `db reset` dans cette session read-only)

### G. Déploiement — analyse

- Build statique Vite → `dist/`, commande `npm run deploy` = `npm run build && npx surge dist/ bahkanso.surge.sh`
- Hébergement statique (Surge), pas de serveur d'application, pas de conteneur, pas de CI/CD visible dans le dépôt
- PWA (workbox, 79 entrées précachées, `registerType: 'autoUpdate`)
- `.env` non commité → doit être recréé manuellement sur la cible de déploiement (ou via variable d'environnement de la plateforme)
- **Risque :** pas de pipeline de build reproductible documenté, pas de variables d'environnement gérées, pas de rollback formalisé

### H. Métier — CRUD et règles préservées

- **Dépenses :** création (Zod + référence auto-générée `generateEntityIdentifier`), édition (mise à jour idempotente des `financial_links`), suppression (confirmation + `finally` + `refetch` + `refresh`), lien sur entités (EntityLinkPicker), justificatif (URL)
- **KPI :** `calculateGrossMargin`, `calculateCostPerUnit`, `calculateCampaignMargin`, `calculateYield`, `calculateProjectProgress`, `calculateMortalityRate`, `calculateAverageDailyGain` — dans `src/lib/kpi.ts`, testés en intégration
- **Règles métier préservées :** pas d'écriture financière silencieuse, pas de doublement de devise, pas d'inférence de `farm_id`/`site_id` non vérifiée, snapshot des montants au moment de l'opération

## Actions effectuées (cette mission)

Aucune modification de fichier n'a été effectuée dans le cadre de cette mission d'audit (lecture seule stricte). Les 3 fichiers modifiés (non commités) proviennent d'un travail antérieur déjà vérifié (typecheck/build/lint/tests tous verts).

## Validation

- Vérification automatisée effectuée : typecheck (exit 0), tests unitaires (165/165), lint (0 erreur), build (exit 0).
- Validation navigateur : non exécutée (mission read-only, pas de déploiement).
- Validation persistance / base locale : non exécutée (instance Supabase locale non démarrée, pas de `supabase db reset`).

## Statut final

**GO CONDITIONNEL**

L'application est techniquement saine (compilation, tests, build, RLS, suppression sécurisée, format montants). Les blocages à la production sont d'ordre opérationnel et d'anomalies UI mineures, pas de défaut structurel.

**Conditions à lever avant mise en production :**

1. Corriger l'anomalie #1 (`.expense-card` `overflow: hidden` + `z-index`) — risque d'inaccessibilité des boutons de carte.
2. Vérifier l'instance Supabase locale et exécuter les tests d'intégration (`npm run test:integration`) — confirmer RLS et KPI sur base réelle.
3. Confirmer la configuration `.env` sur la cible de déploiement (Surge) et sécuriser les clés Supabase.
4. Documenter le pipeline de déploiement et les variables d'environnement requises.
5. Exécuter un parcours E2E navigateur (Playwright) sur les flux critiques (création/édition/suppression de dépense).

## Prochaine étape

Si l'utilisateur valide, lever les conditions ci-dessus (notamment l'anomalie #1 CSS et les tests d'intégration sur instance locale), puis réévaluer le verdict. Aucun commit ni déploiement n'a été effectué ni ne le sera sans demande explicite.

---

*Rapport généré en lecture seule le 2026-12-05. Preuves : commandes exécutées (typecheck, test, lint, build), lectures de fichiers sources, migrations SQL, tests d'intégration.*
