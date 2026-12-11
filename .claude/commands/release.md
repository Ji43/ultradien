---
description: Prépare une mise en ligne (build, bump du service worker, test, commit)
---
Prépare la publication sur GitHub Pages :
1. `python3 build.py --bump` (incrémente `VERSION` dans `sw.js`).
2. `python3 tests/smoke.py` ; stoppe si KO.
3. Montre `git status` et `git diff --stat`, propose un message de commit en français (une ligne), puis commit `index.html`, `sw.js` et les fichiers sources modifiés. **Ne pousse (`git push`) que si l'utilisatrice le demande.**
4. Rappelle le numéro de version du cache (`ultradien-vN`).
