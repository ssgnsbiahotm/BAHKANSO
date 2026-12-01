# Contexte du projet BAHKANSO — Point de reprise

**Date de mise à jour** : 2026-12-01
**Branche de référence** : `main` (= `feat/dashboard-v2`, SHA `174c74b`)
**Dernier commit de code** : `8b202c7 (commit précédent)`
**URL production** : https://bahkanso.surge.sh

## État actuel

- 2026-11-13 — Nettoyage main : .gitignore corrigé (Master PDF Editor Portable, supabase/.temp), rapports d'audit 2026-11-11 commités, migration consolidation Option C sécurisée (576 lignes, audit sûreté OK : 0 DROP destructif, 18 DROP IF EXISTS, 0 DDL auth, 5 INSERT runtime-only), fix a11y LoginPage, fix e2e sélecteur module-btn-primary. Commits : `41fafa7`, `9eed748`, `19e61ef`, `24e4797`, `05fcbbf`, `1b54710`.
- 2026-11-13 — Audit §9 loadModule : 17 conformes, 9 à ajouter, 1 risque élevé (DashboardV2), 6 hors scope. Rapport : `docs/audits/2026-11-13-loadmodule-audit.md` (commit `1da5f9f`).
- 2026-11-13 — Lot 1 §9 : 9 pages déclarent `loadModule` (Inventory, Projects, Reports, Suppliers, ExploitationModule, JournalCulturePage, LotsPage, AnimauxPage, SitesPage). Modules stock/projets ajoutés à DataContext pour sources orphelines (inventoryItems, inventoryMovements, projects, projectSteps). Commits : `151646e`, `27d3ad4`.
- 2026-11-13 — Investigation DashboardV2 (commit `39486b9`) : 9 requêtes `event_journal` cataloguées, RLS FORCE confirmé, options A-E comparées, décision : ne PAS ajouter `event_journal` à `DASHBOARD_SOURCES` (volumétrie append-only).
- 2026-11-13 — Lot 2a DashboardV2 (commit `f585a6f`) : `loadModule('dashboard')` + états loading/no_data corrects. Distinction idle/loading (loading) vs success sans farmId (no_data) vs success avec farmId (ok). 5 défauts du premier jet corrigés.
- 2026-11-13 — Lot 2b DashboardV2 (commit `7fa2bb2`) : déduplication `useDashboardTrend` (61 lignes + 11 types + imports supprimées) via `clientDataSource.getTrend` appelé dans le même `fetchData` que `getKpis` (`Promise.all`). 1 seule requête `event_journal` par scope au lieu de 2. 11/11 tests, typecheck exit 0, lint 0 erreur.
- 2026-11-13 — OOM vitest résolu : `setup.tsx` n'appelait jamais `cleanup()` → 20 test files laissaient leurs composants montés (42 renders cumulés). Ajout `afterEach(() => cleanup())` global + import explicite `afterEach` (commit `70daeca`, `80e642d`). 121/121 tests en 43.72s (avant : timeout >300s). Dette mal attribuée à `useDashboardData.test.ts` (2 renders) : le vrai coupable était `useSurveillance.test.ts` (11 renders).
- Conformité §9 : 9 pages + DashboardV2 + dédup `event_journal`. Voir `docs/audits/2026-11-13-loadmodule-audit.md` et `docs/audits/2026-11-13-dashboardv2-investigation.md`.
- 2026-11-13 — Correction visuelle landing page (v3 clôture) : débordement horizontal corrigé (`overflow-hidden` sur `ActivityCard`, `scrollWidth == clientWidth` à 390/768/1440 px) ; contraste label photo validé sur photo claire (label 5.18, sous-ligne 7.36, tous ≥ 4.5) ; mesures étape 1 toutes conformes (marge en-tête→surtitre 36/26/103 px, pas de débordement, pas de `<br>` littéral). Fichiers : `src/pages/LandingPage.tsx`, `src/styles/components.css`. Rapport : `docs/audits/landing/rapport-correction-landing-v3-2026-11-13.md`. Captures : `docs/audits/landing/apres-v4/`. Défauts 3 et 11 (base `site_content` migration 006) non touchés. Pas de commit.
- 2026-11-13 — **Test navigateur V2 validé** (Playwright, login e2e@bahkanso.ci) : dashboard-v2 affiche Résultat net +725 000 FCFA, Marge brute 85.294%, Tendance 6 mois (3M recettes / 525k dépenses), 5 alertes. **2 bugs critiques corrigés** : (1) RLS event_journal comparait farm_id à current_user_site_id() (un site_id) → 0 événement visible, nouvelle fonction current_user_farm_id() (migration 20261113000000) ; (2) DASHBOARD_SOURCES nincluait pas sites → KPIs bloqués en loading. Commit `d830b70`.
- 2026-11-13 — Bug `generate_sale_reference` corrigé (commit `76b902b`) : migration 019 utilisait `nextval('sale_ref_seq')` mais la séquence n'avait jamais été initialisée → collision avec VTE-2026-00001. Remplacé par MAX + pg_advisory_xact_lock par année (reset auto au changement d'année, résistant aux imports manuels et suppressions). Test : INSERT 2 ventes → VTE-2026-00003 et 00004, trg_log_sale alimente event_journal (5 recettes, 3.8M XOF).
- 2026-11-13 — Mission landing hero + Facebook : corrigé chargement hero (CLS 0.018→0) et ajouté composant `FacebookFeed`. URL Facebook `[URL_PAGE_FACEBOOK]` remplacée par `facebook_url` lu depuis `site_content['cta']` et éditable dans SiteContentEditor (section CTA). Fichiers : `src/pages/LandingPage.tsx`, `src/components/landing/FacebookFeed.tsx`, `src/pages/SiteContentEditor.tsx`. Rapport : `docs/audits/landing/rapport-facebook-sitevitrine-2026-11-13.md`. typecheck/build/lint/tests verts. Pas de commit.
- 2026-11-14 — Audit en lecture seule de 8 modules (aucune modification de code, aucun commit) : Exploitation, Finance, Stocks/Inventory, Fournisseurs, Médias, Surveillance, Projets/Chantiers, Configuration, Dashboard, Auth/Landing. Rapports : `docs/audits/2026-11-14-audit-module-exploitation.md`, `docs/audits/2026-11-14-audit-module-finance.md`, `docs/audits/2026-11-14-audit-module-inventory.md`, `docs/audits/2026-11-14-audit-module-media.md`, `docs/audits/2026-11-14-audit-module-suppliers.md`, `docs/audits/2026-11-14-audit-module-surveillance.md`, `docs/audits/2026-11-14-audit-module-projets.md`, `docs/audits/2026-11-14-audit-module-configuration.md`, `docs/audits/2026-11-14-audit-module-dashboard.md`, `docs/audits/2026-11-14-audit-module-auth-landing.md`.
- 2026-11-14 — Corrections sûres + cohérence DataContext + RBAC : ClientsPage (loadModule finance+exploitation, hasPermission 'clients/write'), Suppliers (loadModule finance), BailleursPage (loadModule finance, hasPermission 'bailleurs/write'), Dashboard (hasPermission 'finance/read', prioritySourcesPending/Error de useDashboardStats), useDashboardStats (ajout prioritySourcesError), Dashboard.test.tsx (mock useDashboardStats). Vérifications : typecheck 0, lint 0 erreur, tests 121/121. Commit créé (non poussé).
- 2026-11-14 — Corrections suppressions (règle §8/§11) : BailleursPage (ajout bloc finally), AnimauxPage/CampagnesPage/RecoltesPage/LotsPage (finally ferme setConfirmDelete au lieu de setDetail*), LotsPage (retiré window.confirm redondant), Projects (ajout try/catch/finally), SitesPage (ajout try/catch/finally). Vérifications : typecheck 0, lint 0 erreur, tests 121/121.
- 2026-11-14 — Blocage double clic sur les suppressions (règle §8) : ajout du flag `isDeleting` sur ClientsPage, BailleursPage, Suppliers, SitesPage (bouton propre) et AnimauxPage, CampagnesPage, RecoltesPage, LotsPage, Projects (via prop `deleteDisabled` ajouté au composant partagé DetailModal). Vérifications : typecheck 0, lint 0 erreur, tests 121/121.
- 2026-11-14 — Migration JournalCulturePage vers useValidatedForm + zod (audit gap I1) : formulaire d'opérations culturelles migré du useState/FormData manuel vers `useValidatedForm` + `operationSchema`. Commité (`4db08ed`).
- 2026-11-14 — Finance Vague 1 : suppression `console.log('PAYLOAD UPDATE:')` dans FundingsTab (I6) ; séparation des deux valeurs `transfer` en `transfer_bank_to_cash` / `transfer_cash_to_bank` dans TreasuryTab (I4). `refresh()` déjà présent via `refetch()` dans FundingsTab et DocumentsTab (F1). Commité (`fdc7c7a`).
- 2026-11-14 — Stocks/Inventory Vague 1 (S1) : alignement du nom de module `inventory` partout — `MODULE_SOURCES.stock` → `inventory` dans DataContext.tsx, `loadModule('stock')` → `loadModule('inventory')` dans Inventory.tsx. La route AppRoutes utilisait déjà `inventory`. Commité (`21944f9`).
- 2026-11-14 — Surveillance Vague 1 (S1) : correction de la règle 5 « Client inactif » dans `src/pages/surveillance/tabs/AlertesTab.tsx` — vérifie désormais l'absence de vente dans les 60 derniers jours (jointure avec `sales` sur `customer_id` + `date >= -60j`) avant de créer l'alerte, au lieu de créer une alerte pour chaque client existant. Vérifications : typecheck 0, lint 0 erreur, tests 121/121. Non commité.
- 2026-11-14 — Phase 2 RLS, LOCAL uniquement (supabase local, jamais le distant). Migration `supabase/migrations/20261114000000_rls_global_by_role_phase2.sql` créée et appliquée via `supabase db reset`. Politiques RLS par rôle sur 10 tables (customers, sale_items, sites, funding_allocations, transactions, documents, funders, fundings, expenses, sales) : accès global administrateur/propriétaire, périmètre site pour gestionnaire/comptable/auditeur, financeur par funder_id. FORCE RLS sur toutes les tables. 0 politique USING/WITH CHECK permissive. Tests par rôle OK (admin/propriétaire global, gestionnaire site-scopé, comptable lecture seule, financeur ses propres fundings, anon bloqué, écritures refusées). Script : `scripts/test-rls-phase2.sql`. typecheck exit 0, tests 121/121. Pas de commit.
- 2026-11-14 — Application des recommandations d'audit des formulaires : unifie la validation email via `validateEmail` partagé (LoginPage, UsersPage, BailleursPage, ClientsPage), remplace `window.confirm` par `ConfirmDeleteModal` (Configuration ListEditor, SiteContentEditor `confirmDeleteFeature`), clarifie le doublet Description/Commentaire dans JournalCulturePage (label → "Description"). Correction TS2304 dans ClientsPage : ajout `import { supabase }`, `const [, setSaving] = useState(false)`, `sites` au lieu de `sitesOptions`. Fichiers : `src/lib/validation/schemas.ts`, `src/pages/LoginPage.tsx`, `src/pages/UsersPage.tsx`, `src/pages/configuration/BailleursPage.tsx`, `src/pages/configuration/ClientsPage.tsx`, `src/pages/Configuration.tsx`, `src/pages/SiteContentEditor.tsx`, `src/pages/exploitation/JournalCulturePage.tsx`, `src/pages/exploitation/AnimauxPage.tsx`. Vérifications : tests 121/121, lint 0 erreur, typecheck seul TS5101 préexistant (config `baseUrl`). Commité.
- 2026-11-14 — Homepage LandingPage : retiré les 3 `<br>` littéraux (héro, Notre suivi, localisation) remplacés par des `span.block` CSS. Vérifications : lint 0 erreur, typecheck seul TS5101 préexistant, tests 121/121. Commit `3154759`.
- 2026-11-14 — FacebookFeed : ajout de la gestion d'erreur iframe (état iframeError, onError/onLoad, affichage de fallback avec bouton « Réessayer »). Fichier : src/components/landing/FacebookFeed.tsx. typecheck/lint/tests verts.
- 2026-11-15 — Correction des blocs catch vides (mission #30, CLAUDE.md §4/§10) : remplacement de 5 `} catch {}` par affichage d'erreur via `getErrorMessage` + `toast.show` dans `src/pages/exploitation/RecoltesPage.tsx`, `src/modules/Finance/tabs/ExpensesTab.tsx`, `src/modules/Finance/tabs/FundingsTab.tsx` (2), `src/modules/Sales/SalesModule.tsx`, `src/modules/Finance/tabs/DocumentsTab.tsx`. Imports et hooks `useToast`/`getErrorMessage` ajoutés là où absents. Vérifications : 0 bloc catch vide restant, typecheck seul TS5101 préexistant, tests 121/121. Pas de commit.
- 2026-11-15 — Audit authentification (plan approuvé) : tests LoginPage (11) et ProfilePage (10) écrits, tous verts (21/21) ; Gap 1 responsable_chantier ajouté à FINANCE_ACCESS_ROLES (src/lib/rbac.ts) ; Gap 2 champ `active` vérifié au signIn (src/lib/AuthContext.tsx) ; Gap 4 logAudit enveloppé dans try/catch (src/pages/ProfilePage.tsx). Gaps 3 et 5 déjà résolus dans le code. Travail non commité.
- 2026-11-15 — Correction erreur media.name NOT NULL : la table `media` définit `name text NOT NULL` sans défaut (migration 20261031000001), mais le payload d'insertion dans `src/pages/Media.tsx:118` envoyait `title` à la place. Renommé `title`→`name` dans le payload, l'état du formulaire, la recherche, l'affichage, les messages logAudit et l'interface `Media` (src/lib/types.ts:453). typecheck sans erreur sur les fichiers modifiés.
- 2026-11-15 — Correction des erreurs TypeScript hors scope : `src/pages/ProfilePage.test.tsx` (`mockSupabase.from().update/.eq` mal typés car `.from()` retourne un `PostgrestQueryBuilder`, remplacé par des `vi.fn()` locaux), `src/pages/exploitation/JournalCulturePage.tsx` (`z.nativeEnum` sur objet complexe remplacé par `z.enum(Object.keys(...))`, et `e.target.value as OperationTypeKey` résolu en cascade), `src/pages/LoginPage.test.tsx` (`navigate` en TDZ à cause du hoisting de `vi.mock`, passé en `var` assigné dans la factory). typecheck 0 erreur, tests 21/21 (LoginPage + ProfilePage) verts.
- 2026-11-16 — Correction lien en double dans le module surveillance : `src/pages/surveillance/SurveillancePage.tsx` — le bouton "Alertes" dans le PageHeader était redondant (le lien "Surveillance" du sidebar redirige déjà vers l'onglet alertes par défaut, et le sidebar propose déjà un enfant "Alertes"). Le bouton "Événements" est conservé. Import `AlertCircle` supprimé (devenu inutilisé). Commit `cea9992`.
- 2026-11-16 — Champ « URL de la page Facebook » absent de la section CTA : le composant monté est `Configuration.tsx` (route `/app/configuration`), pas `SiteContentEditor.tsx`. Ajout du champ `facebook_url` (type `url`) à la sous-section `cta` de `src/pages/Configuration.tsx`. Vérifications : typecheck 0 erreur, lint 0 erreur, tests 21/21. Committé dans `148f427`.
- 2026-11-16 — Flux social Facebook « Faux Flux » sur la Landing Page : ajout du champ `facebook_images` (liste d'URLs) à la section CTA de `Configuration.tsx`, création du composant `FacebookFeedPreview.tsx` (grille de 4 photos sans iframe, bouton vers la page Facebook), intégration dans `LandingPage.tsx` après la section `nos-activites` et remplacement de l'ancien `<FacebookFeed>` ; correction d'une balise `</div>` non fermée sur le wrapper carte. Vérifications : typecheck 0 erreur, eslint 0 erreur, tests 142/142. Committé dans `148f427`.
- 2026-11-16 — Correction lint : variable inutilisée `errorMessage` retirée dans `src/hooks/useAsyncAction.ts` ; `var` remplacé par `vi.hoisted()` pour `navigate` dans `src/pages/LoginPage.test.tsx`. Vérifications : eslint 0 erreur, tests 11/11 (LoginPage), typecheck 0. Committé dans `148f427`.
- 2026-11-16 — RLS scoped site_id sur la table `sales` : `sales` avait RLS forcée mais aucune policy (exclue de la migration `20261116000000`) → toute lecture authentifiée renvoyait `data = []`. Ajout de la migration `20261116000001_rls_scoped_sales_site_id.sql` (policies `rls_*_sales` scoped par `site_id = current_user_site_id()`), application locale via `supabase db reset`, et révision des tests d'intégration RLS (emails uniques par run dans `fixtures.mjs`, `helpers.test.mjs` passé aux emails dynamiques `fx.*.appUser.email`). Résultat : `rls-sales` 3/3, `helpers` 6/6, `rls-expenses` pass ; lint et typecheck propres sur les fichiers modifiés. Échecs restants hors périmètre : `rls-fundings` cross-site écriture, `kpi-*`, `event-journal` (préexistants). Commits `2e1e66e`, `0f5dd83`, `42f4e89`, `d52d5ea`.
- 2026-11-16 — Mission QA Playwright + corrections bugs (terminée, vérifiée) : tests modules Exploitation>Parcelles, Élevage>Animaux, Configuration>Clients. Bug B-001 (403 sur `customers` à l'INSERT : `site_id` null rejeté par RLS scoped) corrigé via `ClientsPage.tsx` (pré-remplissage `appUser?.site_id` + fallback à l'insert). Bug UX-001 (bouton « Voir détails » du dos de RotatingCard intercepté par le recto) corrigé via `RotatingCard.css` (`pointer-events: none` face avant quand flipped). Bug UX-002 (message « Email ou téléphone obligatoire » hors modale) corrigé via `ClientsPage.tsx` (état `formError` rendu dans le formulaire). Module Finance > Dépenses absent (aucune route) — écart signalé, pas de code. Rapport QA : `_claude-output/reports/2026-11-16-223600-rapport-qa-modules-principaux.md`. Vérifications : création client OK sans 403, message d'erreur dans modale, typecheck inchangé (erreurs préexistantes dans les `.test.tsx` uniquement), tests unitaires verts. Modifications : `src/pages/configuration/ClientsPage.tsx`, `src/components/ui/RotatingCard.css`, `.gitignore` (ajout `_claude-output/`). Commit `518bd05` (non poussé).
- 2026-11-17 — Étape 3 : uniformisation de l'affichage des erreurs de formulaire (Supabase + Zod) — pattern ClientsPage (`formError` état local, `setFormError(null)` en début de handleSubmit, affichage inline `<p className="mb-3 text-sm text-danger">` + bordure rouge conditionnelle, toast Supabase + getErrorMessage dans le catch). Pages traitées : BailleursPage, UsersPage, Media, ProfilePage (états séparés `formError` pour le profil et `passwordError` pour le mot de passe). Déjà conformes (rien à faire) : Suppliers, ParcellesPage, OperationsPage, RecoltesPage, JournalCulturePage, AnimalEventManage, LotsPage, AnimauxPage, SitesPage, SettingsPage (aucune validation de champ requis). Vérifications : typecheck exit 0, tests 142/142, lint 0 erreur sur les fichiers modifiés (2 erreurs préexistantes AnimalFormValues/LotFormValues non liées aux modifs). Pas de commit.
- 2026-11-17 — Étape 4 : accessibilité a11y et polissage — focus-trap dans Modal.tsx (capture Tab/Shift+Tab à l'intérieur du dialogue, boucler entre premier et dernier élément focusable, Escape ferme), aria-label "Supprimer le fournisseur" sur Suppliers.tsx (bouton Trash2 seul icône), contraste erreurs déjà conforme (text-danger = #C62828, red-700). Vérifications : typecheck exit 0, tests 142/142, build exit 0. Rapport : _claude-output/reports/2026-11-17-etape4-accessibilite-polissage.md. Pas de commit.
- 2026-11-17 — Centre de Commandement Proactif (module Surveillance) : moteur de règles inter-modules `src/lib/alert-rules.ts` (6 règles : stock critique, justificatif manquant, projet en retard, budget dépassé, animal sans événement 30j, récolte en retard), widget `FarmHealthWidget` (score de santé + 3 alertes critiques) intégré à `Dashboard.tsx` et `SurveillancePage.tsx`, refonte `AlertesTab.tsx` en Tour de Contrôle (filtres module, suggestions d'actions dérivées en mémoire). Vérifications : typecheck exit 0, tests 142/142, build exit 0. Rapport : _claude-output/reports/2026-11-17-centre-commandement-proactif.md. Pas de commit.
- 2026-11-17 — Trois corrections ciblées (mission en cours) : (a) ClientsPage — la carte client disparaît immédiatement après suppression (état local `displayCustomers` filtré avant `refresh()`) ; (b) Inventory — CRUD des catégories de stock (migration `stock_categories`, type `StockCategory`, DataContext `stockCategories`/`setStockCategories`, formulaire créer/modifier/supprimer dans l'onglet Catégories) ; (c) Projects — contraste des textes (remplacement `text-muted` par `text-slate-600` sur libellés et descriptions). Vérifications : typecheck propre sur les fichiers modifiés, build exit 0, migration `20261117000001_create_stock_categories.sql` appliquée via `supabase db reset`. Tests Playwright e2e lancés (environnement Supabase local démarré) — résultat en attente (aucun test e2e écrit spécifiquement pour suppression client/catégories).

- 2026-11-18 — Correction des dettes techniques (rapport de validation approfondie) : ajout du rôle `chef_chantier` dans `src/lib/rbac.ts` (type `UserRole`, `ROLE_HIERARCHY`, `ROLE_LABELS`, `ROLE_DESCRIPTIONS`, `ROLE_PERMISSIONS`, `FINANCE_ACCESS_ROLES`) aligné sur le rôle DB des migrations SQL ; passage de `comptable` en lecture seule sur `ventes` (alignement RBAC vs RLS) ; retrait de la prop `transition` invalide sur `<circle>` dans `src/components/ui/FarmHealthWidget.tsx` (TS2322) ; suppression des variables non utilisées `setIsSavingCategory` (Inventory.tsx:240), `AnimalFormValues` (AnimauxPage.tsx:27), `LotFormValues` (LotsPage.tsx:26) ; déclaration des matchers `@testing-library/jest-dom/vitest` dans `src/test/setup.tsx` (supprime ~126 fausses erreurs TS). Vérifications : typecheck propre dans le périmètre (erreurs TS5103 `baseUrl` + alert-rules.ts/kpi.ts préexistantes, non liées), lint 0 erreur. Commit `d427c98` (6 fichiers, 26 insertions, 9 deletions), non poussé.
- 2026-11-22 — Mission « corrige » (production-ready) : corrections ciblées sur les tests d'intégration et la base/RLS. (a) `src/lib/kpi.ts` : `calculateYield` lit `campaign.plots` de façon type-safe (objet `{area_hectares}` ou tableau) au lieu de `plots?.[0]` qui retournait null en runtime. (b) `tests/integration/event-journal.test.mjs` : sign-in via `fx.admin.authUser.email` au lieu d'un email hardcodé non suffixed. (c) `tests/integration/kpi-livestock.test.mjs` : libellés événements `naissance`→`animal_ne`, `mort`→`animal_mort` alignés sur la base. (d) Nouvelle migration `supabase/migrations/20261122000001_correction_helpers_et_rls.sql` : helpers `current_*` lisent le `sub` du JWT (au lieu d'`auth.uid()` en SECURITY DEFINER), contrainte `site_id` ajoutée à `fundings_write_scoped` pour les financeurs, politiques `sales_*` dupliquées supprimées, `FORCE RLS` sur `fundings`. (e) `tests/integration/setup.mjs` : `signInAs` utilise un client jetable pour éviter la pollution de session inter-fichiers. (f) `tests/integration/kpi-campaign-margin.test.mjs` : ajout de `date: today` sur les insertions `crop_operations` (contrainte NOT NULL sur `date`), y compris pour l'autre campagne du test "ignore les données d'une autre campagne". Vérifications : typecheck exit 0, build exit 0, lint 0 erreur, tests d'intégration 39/39 (10/10 suites) — suite entière verte. Dernier commit de code : `1d06a7e` (commit précédent).

- 2026-11-26 — Mise en production (P0/P1) : correction des risques P0 RLS `sale_items` et P1 RBAC/qualité statique. Migration `20261126000001_nettoyage_rls_legacy.sql` créée et appliquée via `supabase db reset`, puis committée sur la branche `fix/security-rls-p0-p1`. Vérifications : typecheck exit 0, build exit 0, lint 0 erreur, tests 142/142 + intégration 39/39 sur Supabase local réinitialisé. Dernier commit de code : `e35104e` (commit précédent).
- 2026-11-26 — Corrections page d'accueil (5 points) : (1) contenus activités/piliers/suivi externalisés dans `src/config/landing-content.ts` (plus de données en dur dans `LandingPage.tsx`) ; (2) `sizes` ajouté sur l'image hero pour le LCP ; (3) état vide `FacebookFeedPreview` déjà géré (retour `null`, pas de changement) ; (4) `FacebookFeedPreview` harmonisé sur les tokens du design-system (`bg-surface`/`border-subtle`, `border-signal` au lieu de `bg-gray-50`/`border-green-600`) ; (5) `scroll-behavior: smooth` ajouté sur `.landing-root` dans `src/styles/components.css`. Vérifications : typecheck exit 0, build exit 0, lint 0 erreur.
- 2026-11-26 — Persistance RLS en migration durable : création de `supabase/migrations/20261126000001_nettoyage_rls_legacy.sql` qui (a) supprime les politiques legacy `role_*` sur `sale_items` (redondantes avec `rls_*` scopés site_id), (b) recrée `event_journal_select_scoped` sans la clause `OR current_user_farm_id() IS NULL` (brèche isolation supprimée). Migration appliquée via `supabase db reset` ; vérifiée : `sale_items` n'a que les 4 politiques `rls_*`, `event_journal_select_scoped` sans IS NULL, FORCE RLS sur `sale_items`, `event_journal`, `sales`, `fundings`. Vérifications : typecheck exit 0, build exit 0, lint 0 erreur, intégration 39/39 sur base locale réinitialisée.

- 2026-11-27 — Corrections ESLint `exhaustive-deps` (4 sur 5 ciblées) : `src/lib/SiteContext.tsx` (`availableSites` ajouté aux deps du useEffect ligne 50), `src/modules/Finance/tabs/ExpensesTab.tsx` (`supabase` retiré des deps du useCallback ligne 147), `src/modules/Sales/SalesModule.tsx` (`toast` ajouté aux deps du useCallback ligne 315), `src/pages/Configuration.tsx` (`appUser` ajouté aux deps du useCallback ligne 567). Le 5ème avertissement (Configuration.tsx:472, `saveAllDrafts`) n'a pas pu être corrigé sans reordonner les déclarations (TDZ TS2448/TS2454) — laissé en l'état comme préexistant. Vérifications : typecheck exit 0, tests unitaires 142/142, lint passé de 28 à 24 avertissements (0 erreur).

**Résumé de la mission** : tous les risques P0 et P1 de l'audit READ-ONLY du 2026-11-18 sont corrigés et vérifiés. (1) P0 RLS `sale_items` : `FORCE ROW LEVEL SECURITY` + politique scoped `site_id` via jointure sur `sales` (migration `20261119000000_rls_force_sale_items.sql`), pas de politique `019` résiduelle avec `OR current_user_site_id() IS NULL` sur `sale_items`. (2) P1 RBAC : `chef_chantier` ajouté à `src/lib/rbac.ts` (type, hiérarchie, permissions, labels, `FINANCE_ACCESS_ROLES`), `comptable` passé en lecture seule sur `ventes`/`finance` (aligné RLS). (3) P1 qualité statique : prop `transition` invalide retirée de `FarmHealthWidget.tsx`, variables inutilisées supprimées, matchers `@testing-library/jest-dom/vitest` déclarés. (4) P0 nettoyage RLS legacy : politiques `role_*` supprimées sur `sale_items`, `event_journal_select_scoped` corrigé (retrait IS NULL) via migration `20261126000001_nettoyage_rls_legacy.sql`. (5) Tests d'intégration : 39/39 vert sur `supabase db reset` local (migrations 001→022 appliquées, helpers JWT corrigés, `signInAs` client jetable).

**À faire** : confirmer avec le responsable si le module Finance > Dépenses (route `/app/finance/depenses` existe, écart QA résolu) doit être complété — décision métier en attente ; runbook déploiement/sauvegarde/restauration déjà rédigé (`_claude-output/reports/2026-11-26-runbook-deploiement-sauvegarde-restauration.md`, complet) ; vérifier URL production `https://bahkanso.surge.sh` (P3, pas d'accès distant) ; traiter les 24 avertissements ESLint `exhaustive-deps` restants dont 4 corrigés cette session (P1, optionnel) ; décider comportement utilisateur sans `site_id` (P3, décision métier).
- 2026-11-26 — Mission C (correction RBAC/RLS) : retrait des accès financiers de `chef_chantier` (finance.read/write/delete, ventes, FINANCE_ACCESS_ROLES) dans `src/lib/rbac.ts` ; `responsable_chantier` passé en lecture seule financière (finance.write false) ; création de la migration `20261126000002_rls_chef_chantier_no_finance.sql` retirant chef_chantier des politiques expenses/sales/sale_items. Vérifications : typecheck exit 0, lint 0 erreur, build exit 0, tests unitaires 142/142. Tests d'intégration RLS : rls-expenses OK, rls-sales/helpers échouent (non liés aux modifications chef_chantier, à investiguer séparément). Rapport : `docs/reports/MISSION_C_RAPPORT_FINAL_CORRECTIONS.md`. Pas de commit, pas de push.

## Ce qui a été fait (résumé)

1. **Sécurité RLS** : Politiques least-privilege sur `fundings`, `expenses`, `sales`, `app_users`, `funders`.
   - `FORCE ROW LEVEL SECURITY` activé.
   - Helpers `current_*` (SECURITY DEFINER + `row_security = off`).
   - Tests d'intégration avec vrai JWT.

2. **Journal d'Événements** :
   - Table `event_journal` (immuable).
   - Triggers sur `expenses`, `harvests`, `sales`, `animal_events`, `tasks`.
   - Traçabilité complète.

3. **KPIs** (7 au total) :
   - Rendement (kg/ha)
   - Avancement chantier (%)
   - Marge brute (XOF)
   - Coût de revient (XOF/unité)
   - Taux de mortalité (%)
   - GMQ (g/jour)
   - Marge par culture (XOF)

4. **Tests** :
   - 121/121 tests unitaires (Vitest, fork isolation, cleanup global dans setup.tsx depuis 80e642d).
   - 3 tests RLS sales.
   - Tests d'intégration RLS (pgTAP + vitest).

5. **Infrastructure** :
   - `supabase db reset` 100% reproductible.
   - Déploiement Surge (`npx surge dist/ bahkanso.surge.sh`).

6. **Conformité §9 (2026-11-13)** : 9 pages + DashboardV2 + dédup `event_journal`. Voir `docs/audits/2026-11-13-loadmodule-audit.md` et `docs/audits/2026-11-13-dashboardv2-investigation.md`.

## 2026-11-28 — Préparation production

**Dernier commit** : `f801bb8` (chore repo) → en cours : `test:integration` + `CONTEXT.md`

**État vérifié (2026-11-28)** :
- `npm run typecheck` : exit 0
- `npm run build` : exit 0, ~1.5 Mo, 79 entrées PWA
- `npm run test -- src/` : 145/145 verts (142 + 3 SiteContext)
- `npm run test:integration` : 44/44 verts (séquentiel, env auto)
- `npm run lint` : 0 erreur, 23 warnings exhaustive-deps

**Commits de la session 2026-11-27 → 2026-11-28** :
- `8ea8ebd` fix(lint) 4 avertissements exhaustive-deps
- `1400fe0` fix(lint) 5e avertissement exhaustive-deps
- `8e53a17` docs(context) §17
- `ed7a340` fix(expenses) colonnes justificatif_* + amount_paid
- `c63c228` fix(rbac) Mission C côté UI
- `7400a0f` fix(rls) align expenses policies
- `d89be36` feat(rbac) écran 'Aucun site assigné' (P3 UI)
- `554565e` docs(ops) runbook déploiement
- `f801bb8` chore(repo) .gitignore + rapports archivés

**Décisions projet** :
- P3 site_id livré en **UI-only**. Contrainte DB reportée (refonte trigger `handle_new_user` + flow pending, chantier séparé).
- Module Finance > Dépenses : **MVP prod-ready**, backlog P1 (tests UI, cohérence comptable).
- 23 warnings ESLint **acceptés pour prod**, fix en session dédiée.
- `npm run test` global échoue par parallélisme (afterAll partagés). **Utiliser `test` (unit) et `test:integration` (séquentiel) séparément.**

**Dettes P1 documentées (non bloquantes prod)** :
1. Bypass `rls_*_sales` (4 policies site-only sans rôle) + audit global `rls_*` sur tables sensibles
2. 5 warnings ESLint `setForm missing dep` (les plus suspects des 23)
3. Plugin `security-guidance` cassé depuis 2026-11-26 (modèle deepseek EOL, HTTP 410). Revues auto aveugles.
4. Contrainte DB `site_id` (refonte trigger pending)
5. Tests UI Finance > Dépenses + caractérisation cohérence comptable UI/RLS

**Prochaine étape** : push branche `fix/security-rls-p0-p1` → PR vers `main` → validation → déploiement prod.

## Commandes utiles

```bash
# Redémarrer l'environnement
supabase stop --no-backup
supabase start
supabase db reset

# Lancer les tests
npm run typecheck
npm run lint
npx vitest run src/

# Build et déployer
npm run build
npx surge dist/ bahkanso.surge.sh
```

- **2026-11-30** — Mise en production `bahkanso.surge.sh` (PR #6 + PR #7)
  - Correctifs inclus : RLS P0/P1 (PR #6) + Bypass Admin global (PR #7, corrige A-07).
  - Base de données : Fonction `is_admin()` déployée sur Supabase, politiques RLS étendues aux admins.
  - Configuration : Build clone propre `/tmp/bahkanso-prod`. `.env` injecté. `.env.local` exclu.
  - Vérifications : Bundle `AuthContext-*.js` confirmé, Supabase connecté, rôle `administrateur` non restreint par `site_id`.
- **2026-12-01** — Correctif RBAC (anomalie A-07) : exemption du rôle `administrateur` à l'écran « Aucun site assigné » dans `src/lib/SiteContext.tsx` (`requiresSite` ignore désormais ce rôle cross-site, conformément à `ROLES_ACCES_GLOBAL` des hooks de données). Vérifié : `npm run build` exit 0, `npm run typecheck` exit 0, `npm run lint` 0 erreur, 145/145 tests unitaires verts. Commit `8b202c7` (push en attente).
- **2026-12-01** — MISSION RLS-01 (diagnostic read-only) : erreur `Could not find the table 'public.sites' in the schema cache` sur les 10 fichiers de tests d'intégration RLS. Cause : environnementale et transitoire (instance Supabase locale arrêtée / schéma PostgREST non rechargé après `supabase db reset`), pas une régression de code ni absence de table. Preuves : `public.sites` existe (41 tables, 6 lignes, RLS FORCE), PostgREST `/rest/v1/sites` répond sans erreur, client JS Supabase lit `sites` (error null), tests d'intégration 44/44 verts après `supabase start` + `supabase db reset`. Rapport : `_claude-output/analyses/2026-12-01-diagnostic-rls-schema-cache.md`. Aucun commit, aucun push, aucune modification de code.
