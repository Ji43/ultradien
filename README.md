# Ultradien

Minuteur de concentration par blocs ultradiens (90 min au plus) d'après Andrew Huberman : échauffement, recentrages, pause de défocalisation, temps cumulé par tâche et par projet. Appli installable, hors ligne d'abord, synchronisation facultative.

En ligne : https://ji43.github.io/ultradien/

## Développer

Il faut [Node.js](https://nodejs.org) 22 ou plus récent.

```bash
npm install
npm run dev        # serveur local, rechargement immédiat
npm run check      # tout vérifier : style, tests, construction, parcours
npm run format     # mettre le code en forme
```

Au premier lancement des parcours : `npx playwright install chromium`.

Le plan du code est dans [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Publier

Un push sur `main` lance les vérifications, puis la mise en ligne si tout passe. Les appareils installés se mettent à jour à l'ouverture suivante.

Réglage GitHub, une seule fois : *Settings › Pages › Source › GitHub Actions*.

## Synchroniser

Facultatif, voir [docs/SUPABASE.md](docs/SUPABASE.md).
