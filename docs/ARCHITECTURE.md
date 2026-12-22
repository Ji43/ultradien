# Architecture

Appli web installable (PWA), **sans framework** : modules JavaScript, CSS découpé, construits par [Vite](https://vite.dev). Hors ligne d'abord ; Supabase est facultatif.

```
index.html              structure de la page (les vues la remplissent)
src/
  main.js               démarrage : branche les vues, relit les données, lance les services
  constants.js          réglages du rythme (plafond, échauffement, niveaux, causes)
  lib/                  fonctions sans état : dates, fusion, DOM, stockage, focus clavier
  domain/               règles de la méthode : pauses, enchaînement
  state/                store.js (données + enregistrement), selectors.js (lectures calculées), ui.js (affichage, non enregistré)
  services/             monde extérieur : audio, supabase (accès), sync (fusion et envoi), updates (hors ligne, mises à jour)
  actions/              ce que la personne peut faire : lancer un bloc, noter, supprimer, importer…
  app/                  rendu, onglets, zen, horloge, raccourcis clavier
  views/                une vue par zone de l'écran : dessine le HTML et branche ses boutons
  ui/                   petits composants : message, icônes, confettis, confirmation en deux temps
  styles/               un fichier par zone ; index.css fixe l'ordre
public/                 fichiers servis tels quels : manifeste, icônes
tests/unit/             fonctions pures (Vitest)
tests/e2e/              parcours dans un vrai navigateur (Playwright), sur l'appli construite
supabase/schema.sql     table et sécurité par ligne
.github/workflows/      vérification à chaque push, publication depuis main
```

## Sens des dépendances

`views → actions → state → lib`, jamais l'inverse. ESLint refuse tout cycle (`import-x/no-cycle`).

Une action ne connaît pas les vues : elle modifie l'état, l'enregistre, puis demande un redessin par son nom.

```js
state.pause.minutes += 5;
saveState();          // enregistre sur l'appareil et prévient la synchro
render();             // tout redessiner, ou refresh("dial") pour une seule vue
```

Les vues sont déclarées dans `src/app/views.js` : c'est là qu'on en ajoute une.

## Données

- `localStorage["ultradien.v1"]` contient `{ S, LOGS, NOTES }`. **Ces clés sont historiques, ne pas les renommer** : des appareils en contiennent.
- Trois sortes de documents, identiques en local et en base : `state`, `notes`, `log-AAAA-MM`.
- Fusion sans perte (`src/lib/merge.js`) : listes par `id`, le `upd` le plus récent gagne ; les suppressions laissent une marque pour ne pas ressusciter ailleurs.
- Synchro sans interrogation périodique, règles en tête de `src/services/sync.js`.

## Mises à jour

`sw.js` est fabriqué à chaque construction par vite-plugin-pwa, avec l'empreinte de chaque fichier : plus de numéro de version à incrémenter. Son adresse ne doit pas changer, sinon les appareils installés ne se mettraient plus à jour.
