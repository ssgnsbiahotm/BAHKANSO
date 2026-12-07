# Correction : Header scroll — opacité et z-index

## Mission
Corriger le bug critique de production : lors du défilement sur la page Finance, les cartes KPI passent sous/à travers le Header, rendant le texte illisible.

## Cause racine
Le fichier `src/styles/theme-app.css:658` définissait le fond du Header avec une transparence de 5 % :

```css
.header {
  position: fixed;
  top: 0;
  left: 260px;
  right: 0;
  height: 80px;
  z-index: 50;
  background: rgba(20, 30, 25, 0.95);  /* 95 % opaque — 5 % transparent */
  backdrop-filter: blur(10px);
}
```

Lors du scroll, le contenu de la page (cartes KPI, dépenses) défilait *derrière* le header fixe. Comme le fond n'était pas 100 % opaque, le contenu traversait la barre et se mélangeait au texte du Header ("Gestion financière"), le rendant illisible.

## Correctif appliqué
Fichier : `src/styles/theme-app.css` (règle `.header`, lignes 651-660)

```css
.header {
  position: fixed;
  top: 0;
  left: 260px;
  right: 0;
  height: 80px;
  z-index: 50;
  background: #0d1b14;           /* 100 % opaque, identique à app-container */
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--mdn-border-muted);
}
```

- `background: #0d1b14` → fond 100 % opaque (aucune transparence), identique à `.app-container` (`#0d1b14`).
- `backdrop-filter: blur(10px)` conservé : sans effet visuel avec un fond opaque, mais sans inconvénient.
- `border-bottom` ajouté : séparation nette entre le Header et le contenu défilant.
- `z-index: 50` conservé : le Header reste au-dessus de tout le contenu (cartes RotatingCard utilisent z-index 1-10 max).
- `.main-content` (`padding-top: 80px`, `overflow-y: auto`) : le contenu commence sous le Header et défile *en dessous* de lui (header en `position: fixed`). Aucun changement nécessaire.

## Analyse des z-index (absence de conflit)
| Élément | z-index |
|---|---|
| Header (barre fixe) | 50 |
| Sidebar | 50 |
| RotatingCard face avant | 2 |
| RotatingCard face arrière | 1 |
| RotatingCard bouton retour | 10 |
| .main-content | (aucun) |

Le Header (50) est bien au-dessus de toutes les cartes (max 10). Aucun conflit de z-index avec le Layout global ni avec les cartes de dépenses.

## Vérifications effectuées
- `npm run typecheck` : exit 0, aucune erreur TypeScript.
- `git diff` : une seule ligne modifiée (`background: rgba(...) → background: #0d1b14`) + `border-bottom` ajouté.
- Pas de mutation de données (lecture seule / correction CSS uniquement).
- Pas de déploiement en production.

## Limite — preuve visuelle non capturée
La page `/app/finance?tab=expenses` (et tout le layout `AppLayout` avec le Header) est protégée par `RequireAuth` (Supabase Auth) et redirige vers `/login`. Aucune page authentifiée n'est accessible sans identifiants de test.

Conformément à la règle "zéro mutation" (CLAUDE.md §13) et aux ordres du Responsable Projet, aucun compte n'a été créé.

**Pour obtenir la capture demandée (KPI défilant sous un Header opaque et lisible) :**
1. Fournir des identifiants de test valides pour un compte ayant le module `finance`.
2. Naviguer sur `http://localhost:5174/app/finance?tab=expenses`.
3. Scroller vers le bas et capturer l'écran : le Header doit rester net, opaque, le texte "Gestion financière" parfaitement lisible, sans mélange avec les cartes qui passent derrière.

## État
Correction appliquée en local, typecheck vert. En attente des identifiants de test pour compléter la preuve visuelle, puis validation du Responsable Projet avant tout déploiement.
