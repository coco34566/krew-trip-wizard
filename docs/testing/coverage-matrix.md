# KREW — matrice de couverture des tests

Cette matrice décrit les garanties de test à construire. Une fonctionnalité n'est considérée comme couverte que lorsqu'un test exécutable vérifie réellement son comportement dans l'environnement adapté.

## Niveaux

- UT : test unitaire, sans réseau ni fournisseur externe.
- INT : test d'intégration contre une base de test isolée, avec vraies policies/RLS.
- E2E : parcours navigateur avec comptes distincts.
- FOURNISSEUR : contrat/API externe, exécuté ponctuellement et explicitement.

## Matrice initiale

| Domaine KREW | UT | INT / RLS | E2E multi-comptes | Fournisseur | État de l'audit |
|---|---|---|---|---|---|
| Création et configuration d'un voyage | À cartographier | À ajouter/confirmer | Parcours existant à vérifier | — | Partiel, à vérifier |
| Invitations et adhésion | À cartographier | À ajouter/confirmer | Scénarios existants à vérifier | — | Partiel, à vérifier |
| Organisateur et coorganisateur | À cartographier | À ajouter/confirmer | À compléter | — | Non certifié |
| Participant et Star | À cartographier | À ajouter/confirmer | À compléter | — | Non certifié |
| Questionnaires et préférences | Tests unitaires existants | RLS réelle multi-identités requise | À compléter | — | Partiel ; tests SQL statiques insuffisants seuls |
| Disponibilités | À cartographier | À ajouter/confirmer | À compléter | — | Non certifié |
| Votes et choix collectifs | À cartographier | À ajouter/confirmer | À compléter | — | Non certifié |
| Budget et calculs | À cartographier | Selon persistance | À compléter | — | Non certifié |
| Transport | À cartographier | Selon persistance | À compléter | Tests simulés + contrat réel ponctuel | Non certifié |
| Hébergement | À cartographier | Selon persistance | À compléter | Tests simulés + contrat réel ponctuel | Non certifié |
| Activités et destinations | À cartographier | Selon persistance | À compléter | Tests simulés + contrat réel ponctuel | Non certifié |
| Génération IA et planning | Tests moteur déterministes | Persistance à vérifier | Parcours sans appel live requis | Tests live manuels et plafonnés | Non certifié |
| Récapitulatif et partage | À cartographier | À ajouter/confirmer | À compléter | — | Non certifié |
| Archivage et suppression | À cartographier | Vérifier cascades/RLS | À compléter | — | Non certifié |
| Confidentialité et accès aux données | Tests statiques existants | Tests RLS avec identités réelles indispensables | Parcours de refus d'accès | — | Partiel, à renforcer |

## État connu au démarrage du chantier

- Vitest est configuré pour src/**/*.test.* et src/**/*.spec.*.
- Les quatre anciennes suites exclues de Vitest sont converties vers Vitest ; les tests de logique copiée sont remplacés par des assertions sur les helpers réellement utilisés en production.
- Playwright possède 22 fichiers dans tests/e2e/.
- Playwright utilise actuellement un compte QA Supabase distant et des préfixes de voyages de test.
- Le nettoyage E2E est limité aux voyages appartenant au compte QA et portant les préfixes réservés, mais son échec ne fait qu'émettre un avertissement.
- La configuration Playwright ne démarre pas elle-même l'application (webServer absent).
- La configuration Supabase du dépôt référence le projet de production. Le snapshot historique `001_create_schema.sql` est conservé sous `supabase/legacy/` et exclu du rejeu des migrations : il ne correspond pas au schéma applicatif actuel. Le rejeu complet de la chaîne de migrations a réussi sur Supabase local éphémère le 30/12/2026, jusqu'à la migration 20261230100945. Le projet distant n'a pas été lié ni modifié. Les tests RLS ciblés utilisent un fixture PostgreSQL local et sans données, calqué sur les policies de production ; ce fixture ne constitue pas une reconstruction complète du schéma.
- Les workflows E2E distants sont désactivés par défaut et conditionnés à la variable KREW_E2E_ISOLATED_BACKEND_READY. Preview et Production partagent actuellement le projet Supabase de production. Les parcours navigateur restent à relocaliser sur une base de test isolée.

## Validation CI du 30/12/2026

- CI applicative : TypeScript, contrôles ciblés `noUnusedLocals`, Knip, contrat ignore-build, tests unitaires Vitest et build : tous réussis sur la PR #438.
- Intégration RLS : 19 assertions PostgreSQL réussies sur la fixture locale isolée.
- Migrations : rejeu intégral réussi sur une instance Supabase locale éphémère, sans accès ni écriture sur Production.
- Vercel : le contrat ignore-build a été vérifié dans les logs. Une première Preview peut être créée lors du premier déploiement d'une nouvelle branche, car Vercel ne dispose pas encore de SHA précédent ; les commits ultérieurs limités aux tests/docs/migrations sont ignorés avant le build.
- Aucun appel aux fournisseurs de voyage, à Gemini ou à Tavily dans ces contrôles.
- La couverture métier globale et les parcours E2E multi-comptes ne sont pas déclarés exhaustifs.

## Critères pour marquer une couverture comme acquise

1. Le test est réellement exécuté en CI.
2. Il vérifie le comportement, pas seulement la présence d'un fragment de code/SQL.
3. Il utilise un environnement isolé lorsque des données ou des droits sont concernés.
4. Il est déterministe et répétable.
5. Il n'appelle aucun fournisseur payant sans autorisation explicite.
6. Il ne peut pas écrire dans Supabase Production.
7. Son résultat est bloquant lorsqu'il protège une règle métier ou une permission critique.

Mettre à jour cette matrice au fur et à mesure des tests réellement ajoutés et exécutés. Ne jamais transformer « à vérifier » en « couvert » sur la seule base de l'existence d'un fichier de test.


## Mise à jour de l'implémentation — PR #439

- Le fichier `tests/e2e/e2e-safety.ts` impose désormais un mode fail-closed : backend Supabase local sur le port 54321, application locale sur le port 3000, mode fournisseur `safe`, clé anon dans le navigateur et clé service-role locale réservée au processus serveur.
- `playwright.config.ts` refuse les projets Supabase distants et les URL Vercel dès le chargement de la configuration. Il démarre lui-même l'application Vite locale.
- Le workflow `KREW Isolated E2E Smoke` est déclenché uniquement par `workflow_dispatch`. Il démarre Supabase local, rejoue les migrations, crée deux identités QA confirmées dans cette stack, exécute le smoke mobile et détruit la stack.
- Le secret service-role local est validé, transmis uniquement au processus serveur KREW, puis retiré de l'environnement du runner Playwright. Il n'est jamais injecté dans le navigateur.
- Le script Vercel ignore-build traite désormais `scripts/e2e/` comme une modification neutre ; les changements de tests et de documentation ne doivent pas déclencher de Preview.
- L'ancien workflow full journeys qui acceptait une URL distante et le mode fournisseurs réels est désactivé jusqu'à la disponibilité de fixtures déterministes.
- Le smoke isolé couvre désormais deux parcours navigateur : connexion QA, création d'un voyage, invitation, rechargement et persistance ; puis connexion d'un second compte QA, ouverture de l'invitation, adhésion au voyage et accès au début du questionnaire participant. Il n'a pas encore été exécuté manuellement.
- Les parcours participant/coorganisateur/Star, les votes, les transports, les hébergements, la génération du planning, les scénarios d'erreur et l'audit qualitatif ne sont pas encore implémentés dans la suite isolée.
- Les tests du garde-fou sont ajoutés à Vitest. Sur le SHA `3b8be468bc8808ee35e76dad36c4eb097f6679c6`, TypeScript, `noUnusedLocals`, Knip, contrat ignore-build, Vitest et build ont réussi ; la suite RLS locale a réussi avec 19 assertions PostgreSQL.
- Le workflow manuel n'a pas encore été exécuté. Il n'est disponible dans l'interface Actions qu'après intégration du fichier de workflow dans la branche par défaut ; aucune campagne distante ou fournisseur réel n'a été lancée.

Ne pas marquer les domaines du tableau comme E2E couverts sur la seule base de ce smoke. La couverture complète reste non certifiée.
