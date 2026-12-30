# KREW — audit initial du dispositif de qualité (30/12/2026)

## Périmètre inspecté

Inspection de la branche `main` au commit `c6a1e727d816d15ca1870f710eaabc7c5f4708d5` :
- `.github/workflows/pr-build.yml`
- `.github/workflows/krew-e2e.yml`
- `.github/workflows/krew-full-journeys.yml`
- `playwright.config.ts`
- `package.json`
- `tests/e2e/README.md`
- `tests/e2e/golden-trip-flow.spec.ts`
- `tests/e2e/full-trip-flow.spec.ts`
- `tests/e2e/helpers.ts`
- `tests/e2e/e2e-trip-cleanup.ts`
- `tests/e2e/global-setup.ts` et `global-teardown.ts`
- `tests/e2e/test-trip-constants.ts`
- `docs/testing/coverage-matrix.md`
- `supabase/config.toml` et conventions d'environnement identifiées dans `.env.example` / `vite.config.ts`.

Le dépôt contient 14 fichiers de specs Playwright (`*.spec.ts`) dans `tests/e2e/`, en plus des helpers, setup et utilitaires.

## Constat vérifié

### 1. La CI PR n'exécute pas de parcours navigateur
Le workflow `KREW PR build` exécute npm ci, contrôles TypeScript (global non bloquant), contrôles ciblés, Knip, test du contrat ignore-build, Vitest et build. Il ne lance pas Playwright. C'est cohérent avec une CI légère, mais ne valide pas le parcours utilisateur.

### 2. Le smoke E2E est manuel et conditionné
`krew-e2e.yml` n'a que le trigger `workflow_dispatch`. Le job est conditionné par `vars.KREW_E2E_ISOLATED_BACKEND_READY == 'true'`. Il résout une URL de Preview Vercel et utilise un compte QA. Le dépôt indique que Preview et Production partagent actuellement le projet Supabase de Production : l'activation du garde-fou sans séparation réelle du backend serait dangereuse.

Le mode `safe` limite les appels fournisseurs, mais ne rend pas à lui seul la base Supabase isolée.

### 3. Le parcours « golden » est très court
`golden-trip-flow.spec.ts` vérifie connexion QA, création d'un voyage, redirection vers l'invitation, rechargement de la page et présence du voyage dans le dashboard. Il ne vérifie pas l'adhésion d'un deuxième utilisateur, les questionnaires, les votes, les transports, les hébergements, le planning ou la cohérence du résultat.

### 4. Le parcours complet existe, mais il n'est pas sûr pour la routine
`full-trip-flow.spec.ts` couvre un organisateur et un second participant, questionnaires, dates, profil, destination, hébergement, transport, planning et persistance. Il exige explicitement `KREW_E2E_API_MODE=real`, utilise des fournisseurs réels pour certaines étapes et attend des délais de refroidissement. Il utilise aussi l'adresse QA secondaire codée en dur `krew.qa.participant@gmail.com`. Le test peut tenter de créer ce compte si l'authentification échoue, mais un compte nouveau peut exiger une confirmation email. Ce parcours n'est donc pas déterministe ni approprié à chaque PR.

### 5. Risque du nettoyage E2E
Le setup global appelle `runE2EStartupCleanup()`. Le nettoyage récupère la session authentifiée du compte QA puis liste les voyages appartenant à ce compte et supprime les anciens voyages dont le nom commence par un préfixe de test. Les contraintes propriétaire + préfixe limitent le périmètre, mais l'API utilisée est celle du projet Supabase auquel l'application se connecte. Si ce projet est Production, il s'agit bien d'une écriture sur Production. Le nettoyage ne constitue pas une isolation.

Le nettoyage de teardown est best-effort : les erreurs sont des avertissements et ne font pas échouer le test. Cela peut laisser des données de test résiduelles.

### 6. Playwright ne démarre pas l'application
`playwright.config.ts` définit `baseURL`, setup/teardown, navigateurs, traces et retries à zéro, mais aucun `webServer`. Les tests dépendent donc d'une application déjà accessible (typiquement une Preview distante). Il n'y a pas de parcours local reproductible autonome configuré dans Playwright.

### 7. Le workflow full journeys n'est pas un parcours simulé
`krew-full-journeys.yml` est manuel, demande une URL et une confirmation explicite d'appels API réels, puis exécute le parcours avec `KREW_E2E_API_MODE=real`. Le booléen `confirm_live_api_calls` protège les appels fournisseurs, mais l'URL libre et le simple flag `KREW_E2E_ISOLATED_BACKEND_READY` ne prouvent pas à eux seuls que la cible utilise un backend isolé.

### 8. Correction d'une confusion sur les runs récents
Les trois runs en échec sur `main` au commit audité portent les noms `one-shot-triphub-migration`, `one-shot-triphub-candidate-v3` et `one-shot-triphub-candidate-v4`. Ils ne sont pas des campagnes E2E KREW ni les tests unitaires. Les contrôles CI applicatifs, RLS locale et migrations locales ont été observés verts sur la branche de travail `test/krew-test-infrastructure-rebased` au SHA `ecc5d9955eafeb7c8e4469af38a4bff2e9b2ee74`. Ne pas interpréter les échecs des workflows one-shot comme des échecs des tests KREW.

## Diagnostic

Le dépôt dispose de briques utiles, mais pas encore du filet de sécurité demandé :
- les tests unitaires et contrôles de build sont disponibles ;
- les migrations peuvent être rejouées sur Supabase local ;
- une fixture RLS locale ciblée existe ;
- les parcours E2E navigateur existants sont manuels, dépendants d'un backend distant et, pour le parcours complet, d'appels réels aux fournisseurs ;
- l'environnement QA actuel n'est pas physiquement isolé de Production ;
- l'évaluation qualitative du résultat n'est pas une étape structurée avec critères et rapport.

## Priorités de mise en œuvre

1. **Garde-fou anti-production** : tout lancement E2E doit détecter le projet Supabase réel utilisé par le navigateur et refuser le projet de Production avant toute authentification, création ou suppression. Le simple nom de domaine Vercel ou un flag déclaratif ne suffit pas.
2. **Backend de test dédié** : stack locale/éphémère ou projet Supabase distinct ; schéma, migrations, auth, comptes QA et storage propres.
3. **Serveur local Playwright** : lancer l'application avec des variables explicitement injectées vers le backend isolé.
4. **Mode fournisseur simulé** : vérifier que les routes de génération et recherche consomment des fixtures déterministes sans réseau fournisseur.
5. **Parcours multi-rôles déterministes** : créer les comptes QA dans le backend isolé, sans dépendance à une adresse externe ni confirmation email manuelle.
6. **Campagne manuelle unique** : workflow_dispatch uniquement, suites séparées, aucun déclenchement automatique au merge.
7. **Évaluation produit** : rapport par profil, captures, cohérence du voyage et critères de qualité, en plus des assertions fonctionnelles.
8. **Nettoyage strict** : suppression uniquement des données du run dans le backend isolé ; nettoyage non silencieux et vérification post-run.

## Ce qui n'a pas été fait

- Aucun workflow E2E distant n'a été lancé.
- Aucun compte QA ni voyage n'a été créé/supprimé.
- Aucun fournisseur réel, Gemini ou Tavily n'a été appelé.
- Aucun changement n'a été apporté à Supabase ou Vercel.
- Aucun scénario n'est déclaré validé par cet audit de code seul.

Ce document est un audit statique du code et des workflows. Il doit être mis à jour après implémentation et exécution réelle des tests.
