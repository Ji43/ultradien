# Ultradien

Minuteur de concentration par blocs ultradiens (≤ 90 min) d'après Andrew Huberman : échauffement, recentrages, pause de défocalisation, temps cumulé par tâche et par projet. Appli installable (PWA), hors ligne d'abord, synchronisation Supabase facultative.

En ligne : https://ji43.github.io/ultradien/

## Travailler sur le projet

```bash
python3 build.py            # src/ -> index.html
python3 tests/smoke.py      # test de fumée (pip install playwright ; Chrome requis)
python3 build.py --bump     # avant de publier : rebuild + nouvelle version du cache (sw.js)
python3 build.py --offline  # dist/ultradien-hors-ligne.html (un seul fichier, sans synchro)
python3 -m http.server 8000 # puis http://localhost:8000/ (le service worker marche sur localhost)
```

On édite **`src/ultradien.src.html`** (et `src/pwa/*`), jamais `index.html`. Contexte complet pour l'assistant : `CLAUDE.md`.

## Publier (GitHub Pages)

1. `python3 build.py --bump` puis `python3 tests/smoke.py`.
2. Commit de `index.html` + `sw.js` (+ le reste modifié) et push sur la branche principale.
3. Les appareils récupèrent la nouvelle version à la prochaine ouverture (rechargement automatique).

## Synchronisation

Voir `docs/SUPABASE.md` (création du projet, SQL, compte, `config.js`).
