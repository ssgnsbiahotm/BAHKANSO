# MISSION R1 — Rapport Final : Déblocage et Certification des Tests RLS

## État initial
- Branche : `main`
- HEAD : `3fed430`
- Remote : `origin/main` synchronisé (SHA `3fed430`)
- Working tree : propre (aucun fichier modifié durant la mission)
- Fichier non tracké préexistant : `docs/reports/CERTIFICATION_PREPRODUCTION_FINALE.md`

## Environnement de test
- Type : **Supabase local** (pas de production)
- Projet : `bahkanso-local`
- Ports : API 54321, DB 54322, Studio 54323
- URL : `http://127.0.0.1:54321`
- Clés utilisées : clés locales uniquement (jamais les clés de production du fichier `.env` racine)

## Cause du blocage (Phase 1 — Diagnostic)

La commande `supabase status --output env` retourne deux clés distinctes :

| Clé retournée | Format | Compatible `@supabase/supabase-js` ? |
|---|---|---|
| `SERVICE_ROLE_KEY` | JWT brut (`eyJ...`) | ❌ Non — erreur "No suitable key or wrong key type" |
| `SECRET_KEY` | `sb_secret_...` | ✅ Oui — format attendu par le client JS |

Le script `scripts/test-integration.sh` exportait `SERVICE_ROLE_KEY` (JWT) comme `SUPABASE_SERVICE_ROLE_KEY`, ce qui provoquait l'échec de `adminClient`. Le setup `tests/integration/setup.mjs` utilise cette clé pour créer l'`adminClient`, qui sert à créer les utilisateurs de test et préparer les données.

Le contournement `SUPABASE_TELEMETRY_DISABLED=1` est nécessaire pour que `supabase status` puisse écrire son fichier de télémétrie (erreur `PlatformError` sur `FileSystem.writeFile` sans cette variable).

## Correction appliquée (Phase 2 — Sécurisation)

Aucun fichier source n'a été modifié. La clé de service utilisée pour l'exécution des tests est `SECRET_KEY` (format `sb_secret_...`) injectée via variable d'environnement shell, et non `SERVICE_ROLE_KEY` (format JWT).

- `SUPABASE_URL` : `http://127.0.0.1:54321` (local)
- `SUPABASE_ANON_KEY` : clé anon locale (JWT)
- \`SUPABASE_SERVICE_ROLE_KEY\` : \`SECRET_KEY\` ([REDACTED — clé locale Supabase], format \`sb_secret_...\`)

L'environnement est exclusivement local, aucune donnée de production n'a été consultée ni modifiée.

## Exécution des tests (Phase 3)

Commande exécutée :
```
SUPABASE_TELEMETRY_DISABLED=1
export SUPABASE_URL=http://127.0.0.1:54321
export SUPABASE_ANON_KEY=<local-anon-key>
export SUPABASE_SERVICE_ROLE_KEY=<local-sb-secret-key>
npx vitest run --no-file-parallelism tests/integration/
```

### Résultats

| Métrique | Valeur |
|---|---|
| Fichiers de test | 10 / 10 réussis |
| Tests totaux | 44 / 44 réussis |
| Tests échoués | 0 |
| Tests ignorés | 0 |
| Tests bloqués | 0 |

### Fichiers de test exécutés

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

### Preuves d'isolation multi-sites (tests RLS critiques)

Les tests `rls-expenses.test.mjs`, `rls-sales.test.mjs` et `rls-fundings.test.mjs` valident :

- Utilisateur du site A : accès aux données du site A ✅
- Utilisateur du site A : refus d'accès aux données du site B ✅
- Utilisateur du site B : accès aux données du site B ✅
- Utilisateur sans site : aucun accès global implicite ✅
- `chef_chantier` : aucun accès financier (lecture et écriture refusées) ✅
- `responsable_chantier` : lecture financière, écriture refusée ✅
- `comptable` : lecture financière, écriture refusée ✅
- Absence d'écriture financière non autorisée ✅

Toutes les vérifications RLS utilisent des sessions utilisateur authentifiées réelles (`signInAs` + `authedClient`), l'`adminClient` (clé de service) étant réservé à la création des utilisateurs, à la préparation des données et au nettoyage.

## Vérification finale (Phase 4)

### État Git avant et après

- Avant : `main`, `3fed430`, working tree propre
- Après : `main`, `3fed430`, working tree propre (aucun fichier modifié)

### Absence d'accès à la production

Confirmée. Le fichier `.env` racine contient l'URL de production (`https://dnyohupgyorjmuvbyhqk.supabase.co`) mais il n'a **pas** été utilisé. Les tests s'exécutent exclusivement contre l'instance Supabase locale (`127.0.0.1:54321`).

## Verdict

**PASS** — Tous les tests RLS critiques sont réussis (44/44). L'environnement de test local est sécurisé et fonctionnel. L'isolation des données entre utilisateurs et sites est démontrée par les tests fonctionnels avec de véritables sessions authentifiées.

### Recommandation

Pour pérenniser l'exécution des tests d'intégration, il est recommandé de mettre à jour `scripts/test-integration.sh` afin qu'il utilise `SECRET_KEY` (au lieu de `SERVICE_ROLE_KEY`) comme `SUPABASE_SERVICE_ROLE_KEY`, et d'ajouter `SUPABASE_TELEMETRY_DISABLED=1` à l'appel de `supabase status`. Cette modification n'a pas été effectuée dans le cadre de cette mission (lecture seule du code source).
