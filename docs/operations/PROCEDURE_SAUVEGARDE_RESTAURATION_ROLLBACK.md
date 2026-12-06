# Procédure — Sauvegarde, Restauration et Rollback

**Projet** : BAHKANSO — Pilotage agro-pastoral
**Date** : 2026-12-01
**Statut** : Documenté (non exécuté en production)

## A. Sauvegarde

### Périmètre des données à sauvegarder

| Élément | Méthode | Outil | Fréquence recommandée |
|---------|---------|-------|----------------------|
| Base PostgreSQL (Supabase) | pg_dump / snapshot Supabase Dashboard | pg_dump, psql, interface Supabase | Avant toute migration ; quotidien en production |
| Fichiers et documents (Supabase Storage) | Supabase Dashboard → Storage → Backup | Interface Supabase | Avant toute migration ; selon usage |
| Configuration et secrets | Git (versionné) + variables d'environnement hors dépôt | git commit | À chaque changement de configuration |
| Code applicatif | Git | git commit, git push | À chaque lot validé |
| Migrations SQL | Git (dossier supabase/migrations/) | git commit | À chaque nouvelle migration |

### Méthode réellement disponible

#### Sauvegarde de la base locale (développement / tests)

La base locale est gérée par Supabase CLI (Docker). Une sauvegarde complète se fait par dump SQL :

```bash
# L'instance locale doit être démarrée
SUPABASE_TELEMETRY_DISABLED=1 supabase status

# Dump complet de la base locale (port 54322)
PGPASSWORD=postgres pg_dump -h 127.0.0.1 -p 54322 -U postgres -d postgres > sauvegarde_base_locale_$(date +%Y%m%d_%H%M%S).sql
```

**Precondition** : pg_dump installé (vérifié : /usr/bin/pg_dump), instance locale démarrée.

#### Sauvegarde de la base distante (production)

Avant toute migration sur la base distante :

```bash
# À exécuter sur la machine de l'opérateur, jamais par l'agent
pg_dump $DATABASE_URL > sauvegarde_$(date +%Y%m%d_%H%M%S).sql
```

Ou via l'interface Supabase Dashboard : section Backup → prendre un snapshot manuel.

**Precondition** : Accès à la base distante, variable $DATABASE_URL configurée, clé de service distante disponible (jamais affichée, jamais committée).

### Conservation des sauvegardes

Les fichiers de dump SQL doivent être conservés hors du dépôt Git (.gitignore couvre *.sql à la racine). Durée de conservation : à définir par le responsable (recommandé : 30 jours minimum).

### Protection des fichiers de sauvegarde

Les dumps contiennent des données sensibles. Ils ne doivent jamais être committés ni poussés sur un dépôt distant.

### Vérification de l'intégrité

Après création d'un dump, vérifier que le fichier est non vide et commence par l'en-tête PostgreSQL :

```bash
head -5 sauvegarde_*.sql
wc -l sauvegarde_*.sql
```

---

## B. Restauration

### Conditions préalables

- Instance Supabase locale démarrée (supabase status : API sur 127.0.0.1:54321) OU accès à la base distante cible.
- Fichier de sauvegarde SQL disponible et lisible.
- Pour la base distante : accord explicite du responsable.

### Procédure étape par étape (base locale)

```bash
# 1. Vérifier que l'instance locale est démarrée
SUPABASE_TELEMETRY_DISABLED=1 supabase status

# 2. Restaurer le dump
PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres < sauvegarde_YYYYMMDD_HHMMSS.sql

# 3. Vérifier que les tables sont présentes
PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -c "\dt"
```

### Procédure étape par étape (base distante)

```bash
# Restauration depuis un dump — opérateur humain, base distante uniquement
psql $DATABASE_URL < sauvegarde_YYYYMMDD_HHMMSS.sql
```

**Interdit sans accord explicite** : toute restauration sur la base distante par l'agent.

### Vérifications après restauration

- \dt liste les tables attendues (sites, sales, expenses, app_users, etc.)
- SELECT count(*) FROM sites; retourne un nombre cohérent avec la sauvegarde
- Les tests d'intégration RLS passent (npm run test:integration)

### Critères de réussite

- Toutes les tables du schéma sont présentes
- Aucune erreur SQL lors de la restauration
- Les tests d'intégration passent sur la base restaurée

### Critères d'échec

- Erreur SQL pendant la restauration (contrainte, clé étrangère, type manquant)
- Nombre de lignes incohérent avec la sauvegarde d'origine
- Tests d'intégration en échec après restauration

---

## C. Retour arrière applicatif

### Identification de la version stable précédente

```bash
git log --oneline -10
```

Identifier le dernier commit connu comme stable sur la branche de déploiement.

### Procédure de retour à cette version

```bash
# Sur un clone propre
git checkout <commit-stable>
npm run build
npm run deploy   # opération humaine, Surge
```

### Vérification du fonctionnement après rollback

- npm run typecheck : exit 0
- npm run build : exit 0
- npx vitest run src/ : tests unitaires verts
- Navigation sur les pages critiques (login, dashboard, formulaires)

---

## D. Retour arrière base de données

### Différence entre rollback applicatif et rollback SQL

| Type | Périmètre | Outil | Réversibilité |
|------|-----------|-------|---------------|
| Rollback applicatif | Code frontend | git checkout <commit> + redéploiement Surge | Réversible (git) |
| Rollback SQL | Schéma et données | Nouvelle migration corrective | Différentielle (perte de données possible) |

### Identification des migrations réversibles et non réversibles

- Réversibles : migrations utilisant CREATE ... IF NOT EXISTS, ALTER TABLE ... ADD COLUMN IF NOT EXISTS, avec script DROP en commentaire pour retour arrière.
- Non réversibles : migrations utilisant DROP TABLE, DROP COLUMN, TRUNCATE, ou modifiant des données existantes sans backfill.

### Procédure de migration corrective

1. Créer une nouvelle migration supabase/migrations/YYYYMMDDHHMMSS_correction_description.sql
2. L'appliquer localement : supabase db reset (efface toutes les données locales — signaler dans le rapport)
3. Vérifier les tests : npm run test:integration
4. Commettre la migration
5. Appliquer sur la distante : uniquement après accord explicite du responsable

### Conditions nécessitant une restauration complète

- Migration non réversible appliquée par erreur
- Corruption de données détectée après migration
- Règle RLS incorrecte exposant des données entre sites

### Risques de perte de données

Toute migration modifiant une table existante (ALTER, DROP) peut entraîner une perte de données. Une sauvegarde doit être prise avant toute migration sur la base distante.

---

## E. Plan de reprise

### Responsabilités

- Responsable projet : autorise la restauration et le déploiement
- Opérateur : exécute les commandes de sauvegarde, restauration et déploiement
- Agent : ne peut exécuter que sur l'instance locale (jamais de production, jamais de push sans accord)

### Ordre des opérations

1. Vérifier l'état Git (git status --short, branche, HEAD)
2. Prendre une sauvegarde de la base avant intervention
3. Appliquer la correction (migration, code, ou rollback)
4. Vérifier localement (typecheck, build, tests d'intégration)
5. Déployer (opération humaine, Surge)
6. Vérifier en production (responsable)

### Contrôles de cohérence

- git status --short : aucun fichier inattendu modifié
- npm run typecheck : exit 0
- npm run test:integration : 44/44 tests verts sur base locale
- npm run build : exit 0

### Conditions d'autorisation

- Toute modification de la base distante nécessite un accord explicite
- Tout déploiement est une opération humaine
- Aucun secret ne doit apparaître dans les rapports ou commits

### Critères de reprise du service

- Typecheck, build et tests unitaires verts
- Tests d'intégration RLS verts (44/44)
- Pas de régression sur les pages critiques

---

## F. Exercices de validation

### Exercice de restauration sur environnement isolé

Non effectué en production. Cet exercice doit être réalisé sur un environnement isolé (instance Supabase locale) avant toute mise en production.

1. Démarrer l'instance locale : supabase start
2. Créer des données de test via les migrations et seeds locaux
3. Prendre un dump : pg_dump ... > test_backup.sql
4. Réinitialiser la base : supabase db reset (efface toutes les données locales)
5. Restaurer : psql ... < test_backup.sql
6. Vérifier : les tables et données sont présentes
7. Lancer les tests d'intégration : 44/44 verts

**Résultat** : procédure documentée, non encore exécutée sur cet environnement.

---

## Limites et opérations non testées

- La sauvegarde/restauration de la base distante n'a pas été testée par l'agent (pas d'accès distant, CLAUDE.md §13).
- Le rollback Surge n'a pas été testé (opération humaine uniquement).
- La procédure de restauration complète n'a pas été exercée sur l'instance locale.
- Les sauvegardes de Supabase Storage (médias uploadés) ne sont pas couvertes par cette procédure.

## Risques résiduels

- Perte de données locales en cas de supabase db reset sans sauvegarde préalable.
- Règle RLS incorrecte exposant des données entre sites (risque R3 identifié lors de l'audit préproduction).
- Absence de contrainte site_id sur certaines tables (dette P1 documentée, non bloquante).

---

*Procédure documentée mais non exécutée en production. Toute opération sur la base distante nécessite un accord explicite du responsable.*
