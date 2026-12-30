# KREW — stratégie de tests

## À chaque Pull Request

Le workflow `KREW PR build` exécute :
- vérification TypeScript (les erreurs globales préexistantes sont signalées) ;
- contrôles ciblés du Trip Hub ;
- tests unitaires Vitest ;
- build applicatif.

Les tests unitaires restent déterministes : pas de réseau, pas de Supabase distant, pas d'appel Gemini, Tavily ou fournisseur de voyage.

## Tests navigateur

Les tests Playwright existants sont conservés. Les smoke tests distants restent manuels et désactivés tant que Preview ne dispose pas d'un projet Supabase de test réellement séparé de Production.

Les parcours complets qui appellent des fournisseurs réels ne sont jamais lancés automatiquement en CI. Leur lancement doit rester explicite.

## Déploiements Vercel

Le `ignoreCommand` évite un déploiement lorsque le diff ne contient que des tests, de la documentation, des workflows ou des migrations. En cas d'information Git manquante ou de doute, le script laisse le build se poursuivre : la sécurité prime sur l'économie d'un preview.

## Limites connues

- La couverture métier n'est pas exhaustive ; l'existence d'un test ne signifie pas que tout le domaine est certifié.
- Les droits RLS doivent être vérifiés contre une vraie base isolée avant d'automatiser des tests multi-comptes.
- L'historique des migrations du dépôt ne permet pas actuellement un rejeu complet fiable. Ce sujet de cohérence du schéma est distinct de la CI courante et ne doit pas bloquer chaque Pull Request.
- Aucun test CI standard ne doit écrire dans Supabase Production ni consommer les quotas des fournisseurs externes.
