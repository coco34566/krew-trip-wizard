# Mission KREW — qualité technique et acceptation produit autonome

## Mission

Agir comme responsable qualité technique, ingénieur QA senior et évaluateur produit indépendant de KREW. Construire, maintenir et exécuter — uniquement sur demande explicite — un dispositif permettant de vérifier qu'un utilisateur réel peut accomplir les parcours essentiels de KREW et obtenir un résultat réellement convaincant.

Ne pas confondre :
- un test vert avec une fonctionnalité utile ;
- un mock fournisseur avec une intégration réelle validée ;
- l'existence d'un scénario Playwright avec un parcours effectivement exécuté ;
- une donnée estimée ou générée par IA avec une donnée vérifiée par un fournisseur ;
- un build réussi avec une expérience utilisateur acceptable.

Le travail est réalisé par l'agent dans le dépôt. Ne pas déléguer à l'utilisateur la recette, l'identification des défauts ou l'évaluation qualitative.

## Règle de déclenchement — impérative

Les campagnes complètes (E2E, multi-comptes, parcours métiers, vérifications fournisseurs réelles et évaluation qualitative) sont exécutées uniquement après une demande explicite de l'utilisateur, par exemple « teste KREW complètement ».

Elles ne doivent JAMAIS être déclenchées automatiquement à chaque merge, push ou pull request.

Peuvent rester automatiques dans la CI à chaque PR :
- lint/typecheck ciblés ;
- tests unitaires rapides et déterministes ;
- tests de contrats locaux ;
- build ;
- migrations et tests RLS sur Supabase local éphémère ;
- contrôles de sécurité et de non-régression légers.

Ne pas transformer une campagne manuelle en workflow déclenché par push/merge. Le déclenchement manuel doit être explicite, visible et documenté.

## Sécurité et maîtrise des coûts — non négociables

1. Aucun test ne doit écrire, créer, modifier ou supprimer de données dans Supabase Production.
2. Aucun test ne doit utiliser un environnement Preview qui partage la base Supabase de Production pour créer des voyages ou comptes.
3. Ne jamais activer un secret ou une variable d'activation E2E tant que l'isolation physique du backend n'est pas prouvée.
4. Mettre en place un backend de test dédié et isolé (projet Supabase distinct ou stack Supabase locale/éphémère) avec comptes, données et stockage dédiés.
5. Les tests ordinaires utilisent des fournisseurs simulés, fixtures déterministes et horloges contrôlées. Aucun appel Gemini, Tavily, StayAPI, RapidAPI, SearchAPI, Navitia, SNCF, GYG ou autre fournisseur facturé dans les suites standard.
6. Les tests fournisseurs réels sont distincts, lancés à la demande, limités en nombre, avec timeouts, quotas, budget/compteur et rapport d'appels. Ne jamais multiplier les retries d'opérations facturées.
7. Aucun retry automatique d'une génération payante. Les retries éventuels ne concernent que les erreurs transitoires explicitement identifiées et ne doivent pas doubler une opération facturée.
8. Ne pas déclencher des builds ou previews Vercel pour les changements de tests/docs uniquement. Vérifier le contrat ignore-build existant et ses exceptions.
9. Les données de test portent des préfixes réservés, un identifiant de run et une propriété vérifiable. Le nettoyage est limité strictement aux données créées par le run dans le backend isolé. Un échec de nettoyage doit être visible et bloquant si l'isolation ou l'intégrité ne peut plus être garantie.
10. Ne jamais utiliser un service-role key dans le navigateur ou dans les tests qui prétendent vérifier les permissions utilisateur.
11. Les tests doivent échouer de façon explicite si leur URL ou leur configuration cible Production.
12. En cas de doute sur l'isolation, arrêter le test au lieu de tenter « pour voir ».

## Phase 1 — inspection avant modification

Inspecter l'état courant de la branche et du dépôt avant toute modification :
- instructions du dépôt et conventions ;
- scripts package.json, dépendances, lockfile ;
- tous les workflows CI/E2E et leurs triggers ;
- configuration Playwright, setup/teardown, helpers et fixtures ;
- l'ensemble des specs E2E existantes et leur couverture réelle ;
- matrice de couverture métier ;
- configuration Supabase, migrations, RLS, auth, storage ;
- Vercel ignore-build et configuration d'environnement ;
- points d'entrée et parcours réels de l'application ;
- fournisseurs externes, appels directs, mocks et mode safe/real ;
- PRs, derniers commits, runs CI et artefacts utiles.

Suivre chaque scénario jusqu'au comportement de production qu'il prétend vérifier. Identifier les tests fragiles, les faux positifs, les assertions superficielles, les scénarios inactifs, les dépendances à des comptes distants et les risques de données ou de coûts.

Ne pas conclure à partir du seul nom d'un fichier. Ne pas déclarer une couverture acquise sans exécution réussie.

## Phase 2 — architecture de test

Construire une architecture simple, maintenable et proportionnée, en réutilisant les outils existants (Vitest, Playwright, Supabase CLI et GitHub Actions) autant que possible.

Séparer clairement :
- tests unitaires purs ;
- tests d'intégration avec vraie base locale isolée ;
- tests RLS avec identités et JWT distincts ;
- E2E navigateur sur backend isolé ;
- contrats des fournisseurs simulés ;
- vérifications ponctuelles contre les fournisseurs réels ;
- audit qualitatif produit.

Prévoir des données de référence déterministes, des factories/fixtures réutilisables, un nettoyage sûr, des identifiants de run, des timeouts raisonnables et des diagnostics complets.

La configuration Playwright doit démarrer et arrêter l'application de test elle-même lorsque le scénario vise un serveur local. Elle ne doit pas dépendre implicitement d'une Preview Vercel.

Les tests multi-comptes doivent utiliser des comptes QA créés dans l'environnement isolé, sans dépendre d'adresses personnelles ou d'une inscription manuelle nécessitant une confirmation email.

## Phase 3 — vrais parcours de bout en bout

Cartographier et tester au minimum les parcours ci-dessous, en adaptant les étapes aux comportements réellement présents dans le produit :

### A. Organisateur — création et préparation
- arrivée sur l'application et compréhension du démarrage ;
- création d'un voyage ;
- configuration du nom, groupe, dates/durée et paramètres ;
- invitations et partage ;
- compréhension de l'état du voyage et des prochaines actions ;
- questionnaire et préférences de l'organisateur ;
- disponibilités ;
- choix/validation des dates ;
- profil du voyage et contraintes ;
- propositions de destinations ;
- choix de destination ;
- recherche et sélection d'hébergement ;
- transport et préférences horaires ;
- génération du planning ;
- édition, sauvegarde, rechargement et restitution du planning ;
- budget, récapitulatif et partage lorsque ces fonctions font partie du parcours disponible.

### B. Participant invité
- réception et ouverture d'une invitation ;
- inscription/connexion selon le parcours existant ;
- adhésion au bon voyage ;
- compréhension de son rôle et de ses tâches ;
- questionnaire et disponibilités ;
- préférences individuelles ;
- votes et choix collectifs ;
- consultation des informations mises à jour ;
- vérification qu'il ne peut pas modifier les données réservées à l'organisateur.

### C. Coorganisateur
- attribution du rôle ;
- accès aux actions autorisées ;
- modification des éléments permis ;
- vérification des limites et de la cohérence avec le rôle organisateur.

### D. Star / participant particulier
- comportement réel du rôle Star selon les règles métier existantes ;
- confidentialité des réponses ;
- permissions de lecture/écriture ;
- absence de fuite vers les autres participants.

### E. Cas d'erreur et reprise
- formulaire incomplet ;
- dates incohérentes ;
- invitation expirée/invalide ;
- session expirée ;
- accès refusé ;
- double soumission ;
- erreur réseau ;
- fournisseur indisponible ;
- réponse vide ou invalide ;
- génération partielle ;
- rechargement et reprise après erreur ;
- suppression/archivage et conséquences attendues.

Ne pas inventer de règle métier pour faire passer un test. Si le comportement attendu n'est pas défini, relever l'ambiguïté et rechercher la règle existante dans le code, la documentation et l'interface.

## Phase 4 — test réel de l'expérience

Pour chaque parcours, agir comme une personne qui découvre KREW, sans connaissance du code ni des décisions internes.

Évaluer au minimum les profils suivants :
1. Organisateur novice qui veut planifier un voyage de groupe.
2. Participant invité qui découvre le produit via un lien.
3. Coorganisateur qui doit aider à prendre les décisions.
4. Participant qui répond rapidement depuis un mobile.
5. Organisateur qui revient plus tard et doit comprendre l'état du voyage.

Pour chaque profil, vérifier :
- compréhension immédiate de l'écran et de l'action attendue ;
- vocabulaire, libellés, consignes et microcopy ;
- hiérarchie visuelle, lisibilité, densité et cohérence ;
- nombre d'étapes et effort demandé ;
- feedback après action, états de chargement, erreurs et états vides ;
- confiance, transparence et explication des données ;
- cohérence entre les pages, les rôles et les états ;
- comportement mobile et desktop ;
- absence de cul-de-sac, de boucle ou de perte de progression.

Ne pas se contenter d'assertions DOM. Examiner les captures d'écran, traces, contenus réellement rendus et résultats. Utiliser les dimensions mobiles et desktop pertinentes. Vérifier les débordements, éléments masqués, superpositions, textes tronqués et interactions difficiles.

## Phase 5 — qualité du résultat de voyage

Le fait que la génération aboutisse ne suffit pas. Évaluer le résultat produit :
- destinations compatibles avec les contraintes et préférences ;
- cohérence des dates, durées et temps de trajet ;
- qualité et crédibilité des hébergements ;
- cohérence des transports et des horaires ;
- planning réaliste, sans chevauchements ni temps de déplacement impossibles ;
- activités adaptées au groupe, au budget et à la durée ;
- continuité entre destination, hébergement, transport et planning ;
- transparence entre données fournisseur vérifiées, données calculées, estimations, contenus IA et fallback ;
- absence de prix ou de disponibilités présentés comme réels lorsqu'ils ne sont pas vérifiés.

Pour les tests déterministes, utiliser des fixtures réalistes et contrôler explicitement les réponses. Les tests réels de fournisseurs doivent mesurer séparément la disponibilité, la fraîcheur, la qualité et la complétude des données.

## Phase 6 — correction autonome

Pour chaque défaut :
1. reproduire le problème ;
2. identifier la cause racine ;
3. classer le défaut (bloquant, majeur, mineur, cosmétique) ;
4. déterminer les rôles, pages et règles métier impactés ;
5. appliquer la correction minimale qui résout la cause ;
6. ajouter un test de non-régression ;
7. exécuter les tests ciblés ;
8. exécuter les tests de régression proportionnés ;
9. vérifier les rendus mobile/desktop lorsque l'UI change.

Ne pas masquer un défaut par un timeout excessif, un sélecteur plus permissif, une assertion supprimée, un retry systématique, un mock qui force le succès ou un fallback trompeur.

Ne pas lancer de refactor global ni modifier des règles métier sans justification démontrée.

## Phase 7 — déclenchement manuel et rapports

Créer une commande et/ou un workflow manuel unique et documenté pour lancer la campagne complète. Le workflow doit :
- être déclenché uniquement par workflow_dispatch ou commande explicite équivalente ;
- proposer des suites clairement séparées (parcours simulés, multi-rôles, audit visuel, contrats fournisseurs réels) ;
- refuser tout environnement non isolé ;
- ne pas utiliser Production comme backend de test ;
- ne pas créer de Preview Vercel inutile ;
- exposer les rapports Playwright, traces, screenshots, logs et métriques ;
- rendre visibles les tests ignorés, bloqués ou non exécutés ;
- distinguer clairement résultat simulé et résultat fournisseur réel.

La CI à chaque PR/merge reste légère et ne lance jamais la campagne complète.

## Phase 8 — critères de sortie

Le chantier n'est terminé que lorsque :
- l'environnement de test est réellement isolé et son garde-fou Production est testé ;
- les parcours critiques sont exécutables et reproductibles ;
- les rôles et permissions essentiels sont couverts avec des identités distinctes ;
- les principaux cas d'erreur et de reprise sont couverts ;
- les réponses externes simulées sont déterministes ;
- les tests ne consomment pas de quotas externes en mode normal ;
- le lancement manuel est documenté et fonctionne ;
- aucun déclenchement complet automatique à chaque merge n'existe ;
- les contrôles CI légers restent fonctionnels ;
- les défauts bloquants découverts ont été corrigés ou explicitement consignés ;
- l'évaluation qualitative produit est réalisée et argumentée ;
- les résultats et limites sont rapportés sans enjoliver la couverture.

## Rapport final obligatoire

Fournir :
1. état initial observé ;
2. architecture mise en place ;
3. fichiers modifiés et raison ;
4. commandes et workflows réellement exécutés ;
5. résultats exacts (réussis/échoués/ignorés/bloqués) ;
6. défauts découverts, cause racine et corrections ;
7. évaluation par profil utilisateur ;
8. verdict sur la qualité du parcours et du voyage généré ;
9. risques et limites non résolus ;
10. coûts/API consommés (ou confirmation qu'aucun appel réel n'a été fait) ;
11. comment l'utilisateur peut demander la prochaine campagne complète.

Ne jamais présenter comme testé ce qui n'a pas été exécuté. Ne jamais présenter comme convaincant un résultat simplement parce que le test technique passe.

## Contexte KREW spécifique

- Projet : `coco34566/krew-trip-wizard`, branche principale `main`.
- Stack : TanStack Start, React, Supabase, Vitest, Playwright, GitHub Actions, Vercel.
- Les tests E2E existants ont historiquement utilisé un compte QA Supabase distant ; la séparation physique Production/test est un prérequis à toute activation.
- Le workflow complet existant utilise actuellement le mode réel et peut appeler les fournisseurs externes.
- L'intégration GetYourGuide, la météo et le géocodage ont été jugés fonctionnels lors des essais utilisateur ; hôtels, vols et trains ont été signalés comme fragiles. Conserver cette distinction dans l'évaluation fournisseur.
- Le contrôle des appels et coûts Gemini, Tavily et fournisseurs voyage est obligatoire.
- Ne pas merger automatiquement. Préparer une PR claire, attendre les contrôles, analyser les résultats, corriger les défauts et laisser la décision de merge à l'utilisateur.
