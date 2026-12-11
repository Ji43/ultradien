---
description: Reconstruit index.html depuis src/ et lance le test de fumée
---
1. Lance `python3 build.py`, puis `python3 tests/smoke.py`.
2. Si un test échoue, corrige la **source** (`src/…`), jamais `index.html`, et recommence.
3. Résume en une phrase le résultat.
