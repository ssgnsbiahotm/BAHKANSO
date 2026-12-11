# Audit de Performance — BAHKANSO

**Date** : 2026-12-10  
**Auteur** : Claude Code (à la demande du Responsable Projet)  
**Environnement** : Build de production local (`npm run build`), Surge (`bahkanso.surge.sh`)  
**Statut** : Rapport d'analyse uniquement — **aucune implémentation, aucun déploiement** (feu vert du responsable attendu avant toute modification).

---

## 1. Méthode

- Build de production : `npm run build` (Vite + rolldown, minification oxc, chunkSizeWarningLimit 500 Ko).
- Mesure des tailles des chunks dans `dist/assets/`.
- Analyse du code source : routing, composants d'images, requêtes Supabase, configuration PWA.
- Pas de mesure de temps de chargement réel (pas de navigateur/Lighthouse disponible dans cet environnement).

---

## 2. État actuel — Bundle de production (AVANT optimisation)

Taille totale de `dist/` : **~1,9 Mo** (dont `dist/assets/` ~1,7 Mo).

Chunks les plus lourds (non gzippé / gzippé) :

| Chunk | Taille | Gzip | Note |
|-------|--------|------|------|
| `index-B7eD_-_V.js` | 456,70 Ko | 150,01 Ko | Chunk d'entrée (route + App) |
| `AuthContext-BYoPoTHl.js` | 219,19 Ko | 56,91 Ko | Auth (toujours chargé) |
| `Finance-CKAyRiAr.js` | 89,00 Ko | 17,09 Ko | Module Finance |
| `schemas-nfjI-My0.js` | 86,33 Ko | 24,54 Ko | Schémas Zod |
| `Configuration-CQPErdGF.js` | 50,79 Ko | 13,33 Ko | Page Configuration |
| `SurveillancePage-LygwdlN5.js` | 36,27 Ko | 9,17 Ko | Page Surveillance |
| `LandingPage-BHKi199K.js` | 28,81 Ko | 7,20 Ko | Page d'accueil |
| `Dashboard-BMipWD6G.js` | 23,59 Ko | 7,22 Ko | Dashboard |
| Autres | < 20 Ko chacun | < 6 Ko | — |

**Observation** : le chunk d'entrée `index` (456 Ko) et `AuthContext` (219 Ko) dominent le chargement initial. `Finance` (89 Ko) est lazy-loadé (bon), mais son poids reste notable.

---

## 3. Analyse par domaine

### 3.1 Images (statiques et affichage)

**Constat** :
- `public/images/` contient uniquement :
  - `hero-projet.jpg` : **216 Ko** (JPEG, statique, utilisé comme hero de la landing).
  - `logo.svg` : 433 octets (SVG déjà léger).
- `hero-projet.jpg` n'est pas en `.webp` : 216 Ko est trop lourd pour un hero sur mobile.
- Plusieurs balises `<img>` brutes n'ont **pas** l'attribut `loading="lazy"` :
  - `src/pages/Media.tsx:246,286,344` (médiathèque, aperçu).
  - `src/pages/Configuration.tsx:1154,1335,1340,1346,1352,1358` (préhéros/favicons).
  - `src/pages/LandingPagePrototype.tsx:64,274`.
  - `src/components/landing/MediaPicker.tsx:55,123`.
  - `src/components/landing/FacebookFeedPreview.tsx:46`.
  - `src/components/ui/Logo.tsx:35`.
- Un composant `OptimizedImage` existe déjà (`src/components/ui/OptimizedImage.tsx`) avec `loading="lazy"` + `decoding="async"` par défaut, mais il n'est utilisé que dans 6 fichiers (`SettingsPage`, `Dashboard`, `LandingPagePrototype`, `Configuration`, `LandingPage`, `MediaPicker`).

**Écart** : les images de la médiathèque et de Configuration ne profitent pas du lazy-loading centralisé.

### 3.2 Compression à l'upload (côté client)

**Constat** : `src/lib/image-resize.ts` existe déjà et propose `resizeImage()` avec des préréglages :
- `LOGO_RESIZE` (300×300, qualité 0.85, PNG).
- `FAVICON_RESIZE` (64×64, qualité 0.9, PNG).
- `HERO_RESIZE` (1600×600, qualité 0.8, WebP).

**Constat** : `Configuration.tsx` importe et utilise déjà `resizeImage` avec `LOGO_RESIZE`, `FAVICON_RESIZE` et `HERO_RESIZE` (lignes 40, 634, 709, 787). La compression côté client est donc **déjà en place** pour les uploads de branding (logo, favicon, hero).

**Écart** : à vérifier si d'autres points d'upload d'images (médiathèque `Media.tsx`, `MediaPicker`) utilisent également `resizeImage` ou envoient le fichier brut (risque d'upload de fichiers > 5 Mo non compressés).

### 3.3 Code splitting / lazy loading des routes

**Constat** : `src/routes/AppRoutes.tsx` utilise `React.lazy()` pour **toutes** les pages, y compris `FinanceModule`, `Configuration`, `Media`, `SurveillancePage`, `Dashboard`, `LandingPage`. Chaque page est un chunk séparé. Le code de la Finance n'est pas chargé sur la landing ni le Dashboard. ✅ Conforme.

**Écart** : aucun à ce niveau. Le lazy loading est déjà généralisé.

### 3.4 Icônes (Lucide React)

**Constat** : tous les imports sont nominatifs, par exemple `import { TrendingUp, TrendingDown, Minus } from 'lucide-react'`. Aucune importation globale `import * as LucideIcons`. `vite.config.ts` exclut `lucide-react` de `optimizeDeps` (bon pour le tree-shaking). ✅ Conforme.

### 3.5 Réseau — PWA et cache

**Constat** : `vite-plugin-pwa` est configuré (`registerType: 'autoUpdate'`, `workbox` avec `globPatterns: ['**/*.{js,css,html}']`). `runtimeCaching` présente pour Google Fonts (`StaleWhileRevalidate` stylesheets, `CacheFirst` webfonts, 1 an). `skipWaiting` + `clientsClaim` activés.

**Écart** : aucun runtimeCaching pour les requêtes Supabase (API) ni pour les images uploadées dans le bucket `app-assets`. Les assets JS/CSS/HTML sont mis en cache par Workbox (génération de SW).

### 3.6 Requêtes Supabase — `select('*')`

**Constat** : de nombreuses requêtes dans `src/lib/DataContext.tsx` (lignes ~175-204) et `src/lib/dashboard/dashboard-data-source.ts:155` utilisent `.select('*')`, récupérant toutes les colonnes de tables potentiellement larges (`transactions`, `documents`, `media`, `crop_operations`, `harvests`, `animals`, `inventory_items`, etc.). `src/lib/AuthContext.tsx:39` aussi.

**Écart** : récupération de colonnes inutiles (gaspillage bande passante, ralentissement des requêtes sur tables volumineuses).

---

## 4. Propositions d'optimisation (sans implémentation)

### 4.1 Images
1. **Convertir `public/images/hero-projet.jpg` en `.webp`** (ou le remplacer) pour réduire son poids (216 Ko → cible < 60 Ko).
2. **Remplacer les `<img>` bruts par `OptimizedImage`** (ou ajouter `loading="lazy"`) dans `Media.tsx`, `Configuration.tsx`, `LandingPagePrototype.tsx`, `MediaPicker.tsx`, `FacebookFeedPreview.tsx`, `Logo.tsx`.
3. Vérifier que l'upload de la médiathèque (`Media.tsx`, `MediaPicker`) utilise `resizeImage` avant envoi vers Supabase Storage (si ce n'est pas le cas, l'intégrer).

### 4.2 Pages / Code splitting
- Aucune modification requise : le lazy loading est déjà complet. Confirmer simplement qu'aucune page lourde n'est importée de manière statique dans le chunk d'entrée.

### 4.3 Réseau / PWA
- Ajouter du `runtimeCaching` Workbox pour les requêtes Supabase (API REST) et les objets du bucket `app-assets` (stratégie `CacheFirst` avec expiration), afin de servir en cache hors réseau / répétition.

### 4.4 Requêtes Supabase
- Remplacer les `.select('*')` par des sélections précises (`select('id, label, amount')`) dans `DataContext.tsx` et `dashboard-data-source.ts`, en commençant par les tables les plus grosses (`transactions`, `documents`, `media`, `animals`, `inventory_items`).

---

## 5. Recommandation et prochain pas

L'application est déjà bien optimisée sur deux des quatre domaines demandés (lazy loading des routes, imports Lucide individuels, compression d'upload côté client via `image-resize`). Les gains les plus rapides et mesurables se situent sur :

1. Le format WebP du hero (-150 Ko environ sur l'image statique).
2. Le lazy-loading systématique des `img` de la médiathèque et de Configuration.
3. Le `select('*')` → sélections précises sur les grosses tables.

**Action demandée** : feu vert du Responsable Projet pour implémenter ces optimisations, puis mesurer l'impact (taille du bundle avant/après, poids des images) et déployer. Aucun déploiement n'a été effectué dans le cadre de cet audit.

---

## 6. Preuves

- `npm run build` : exit 0, `dist/` ~1,9 Mo.
- Chunks détaillés : ci-dessus (tableau §2).
- `image-resize.ts` : `src/lib/image-resize.ts:16-80`.
- Usage `resizeImage` dans `Configuration.tsx` : lignes 40, 634, 709, 787.
- `OptimizedImage` : `src/components/ui/OptimizedImage.tsx:9-27`.
- Routes lazy : `src/routes/AppRoutes.tsx:9-33`.
- `select('*')` : `src/lib/DataContext.tsx:175-204`.
