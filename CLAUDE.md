# Ultradien — contexte pour Claude Code

Appli web personnelle de concentration (méthode ultradienne d'Andrew Huberman). Une seule utilisatrice, qui s'en sert au bureau (PC) et à la maison (tablette Lenovo, Chrome), hors ligne comme en ligne. Interface **en français**, tutoiement, textes au féminin dans les messages de connexion (« Connectée »). Lire `PRODUCT.md` (produit) et `DESIGN.md` (direction visuelle) avant toute modification d'interface.

## Principe produit (à ne pas casser)

- Bloc de concentration ≤ 90 min (plafond, pas durée imposée), précédé d'un échauffement de 5 à 10 min ; « Je me recentre » note un décrochage sans culpabiliser ; la pause de défocalisation (10–30 min, sans écran) est une consigne, pas un compte à rebours.
- Modes profond / léger, rituel d'entrée, son d'ambiance, budget profond quotidien, totaux par tâche et par projet, note de concentration en direct (touche N), mode zen (touche Z, seulement pendant un bloc), notes (onglet Notes). « Terminer la session » clôture en un seul clic et affiche la page du jour. La fonction « prochaine étape » a été retirée à la demande de l'utilisatrice (d'anciens champs `t.next` peuvent subsister dans les données : ignorés, ne pas les réafficher).
- Bloc resté ouvert appli fermée ou en veille : l'appli écrit un signe de vie toutes les 15 s (`ultradien.seen`, par appareil ; `S.active.dev` = appareil d'origine). À la réouverture, au-delà de 15 min de silence pendant un bloc de cet appareil, elle **demande** où l'arrêter (`beat`, `staleHTML`, `closeStale`) : à la dernière activité, jusqu'à maintenant (plafonné à la durée choisie en profond), ou ne pas l'enregistrer. Ne jamais clôturer ces blocs automatiquement (veille de tablette pendant un vrai bloc).
- Gamification douce (choisie par l'utilisatrice, rien d'autre) : accueil « Tu en étais là » (tâche et dernier bloc) à la 1re ouverture du jour et « Bon retour » après 3 jours pleins sans bloc (`renderWelcome`) ; onglet **Carnet** (ids `tab-hist`/`view-hist` conservés) avec grille « année en pixels » et page du jour en tampons (`renderYear`, `dayPageHTML`), page du jour affichée aussi à la clôture de session (`renderTodayPage`). Confettis de papier (canvas, ~2 s, `confetti()`) à chaque bloc enregistré : fin de bloc profond, pause en léger, « Terminer la session » pendant un bloc léger ; jamais pour un bloc oublié rangé via la question de réouverture, ni avec `prefers-reduced-motion`. Tout est **déduit de l'historique** : ne rien écrire de nouveau dans les documents synchronisés pour ces fonctions. À venir : tampon « bloc mené à terme » (durée choisie tenue, quelle qu'elle soit), bilan de la semaine et mémoire longue. Exclus par l'utilisatrice : séries/streaks, points, classements, notifications, pastille d'icône, rendez-vous d'agenda.
- Lancer un bloc = 2 gestes au plus. **Les données de l'utilisatrice ne se perdent jamais** : toute suppression doit se refléter dans les stats, toute fusion de synchro doit être sans perte.
- **Doit marcher hors ligne en toute circonstance.** Le réseau n'est qu'un bonus.

## Architecture

Une seule page HTML/CSS/JS **sans framework ni dépendance**, assemblée par un script Python.

```
src/ultradien.src.html     SOURCE UNIQUE (CSS + HTML + JS). C'est là qu'on travaille.
src/pwa/sync.part.js       synchro Supabase, installation (beforeinstallprompt), enregistrement du service worker
src/pwa/ui.part.html       lignes « Installer l'appli » + « Synchronisation » du panneau Sauvegarde
src/pwa/install-btn.part.html  bouton « Installer » de l'en-tête
src/fonts.css.tpl + fonts/ polices Patrick Hand (woff2 → base64 injectées dans la page)
src/head.html              <head> de la version PWA (manifest, icônes, config.js)
build.py                   assemble tout → ./index.html  (ou --offline, --bump, --check)
index.html                 SORTIE DU BUILD, déployée telle quelle (ne jamais l'éditer à la main)
sw.js                      service worker (cache hors ligne) — VERSION à incrémenter à chaque mise en ligne
manifest.webmanifest, icons/, config.js, supabase.sql   fichiers servis tels quels
tests/smoke.py             test de fumée Playwright
dist/                      sorties annexes (hors ligne), ignorées par git
```

Flux de travail : **éditer `src/…` → `python3 build.py` → `python3 tests/smoke.py` → `python3 build.py --bump` avant de publier** (le `--bump` change la version du cache, sans quoi les appareils gardent l'ancienne page).

Hébergement : GitHub Pages, dépôt `ji43/ultradien`, publication depuis la branche principale, **racine** du dépôt → https://ji43.github.io/ultradien/ . Pas de CI : `index.html` construit est commité.

### Marqueurs d'injection (dans `ultradien.src.html`)
`/*%%FONTS%%*/`, `<!--%%INSTALLBTN%%-->`, `<!--%%SYNCUI%%-->`, `/*%%SYNC%%*/` — chacun doit apparaître **exactement une fois** (le build vérifie). `python3 build.py --check` compare la source au `index.html` commité.

### Particularité héritée : mode « artifact claude.ai »
La source contient encore un bloc `if(IN_ARTIFACT) (async () => {…})()` (en toute fin de script) : l'appli a d'abord été publiée comme artifact claude.ai (stockage `db` de la plateforme). Il ne s'active que si `window.claude.use` existe, donc inoffensif ailleurs. Il peut être supprimé si l'artifact est abandonné ; ne pas le casser sans l'avoir décidé.

## Données et synchro

- État local : `localStorage["ultradien.v1"]` = `{S, LOGS, NOTES…}` (`LS_KEY`, `saveLocal()`/`loadLocal()`). Autres clés : `ultradien.session|dirty|lastSync|known|zen|updated|welcome|seen|device`.
- Trois sortes de documents, identiques en local et en base : `state` (projets, tâches, réglages, séance active, tombstones `S.deleted`), `notes` (`{items:[{id,text,at,taskId,sid,done,upd}|{id,del:true}]}`), `log-YYYY-MM` (sessions du mois). `persist(docId, body)` écrit en local puis signale le document « sale » à la synchro.
- Fusion sans perte : listes par `id`, la plus récente `upd` gagne (`mergeSessions`, `mergeNotes`, `mergeById`) ; les suppressions passent par des **tombstones** (`S.deleted.{t,p,s}`, `{id,del:true}` pour les notes) pour qu'une suppression se propage sans ressusciter ailleurs. Toute évolution du modèle doit rester compatible avec les données déjà stockées (`normalize()`).
- Supabase (table `ultradien_docs`, RLS par utilisateur, voir `supabase.sql` et `docs/SUPABASE.md`) : synchro **économe, sans polling** — GET des seules têtes `?select=id,updated_at`, téléchargement des seuls documents modifiés (table `known` en localStorage), envoi des documents « sales » 30 s après un changement, au passage en arrière-plan (`visibilitychange`) et à `pagehide`. Ne pas réintroduire de `setInterval` de synchro (demande explicite de l'utilisatrice).
- `config.js` contient l'URL du projet Supabase et la clé **anon** (publique par conception, protégée par la RLS). Ne jamais y mettre de clé `service_role`.

## Service worker (`sw.js`)

Page, `config.js`, manifeste : réseau d'abord (4 s) puis cache. Icônes : cache d'abord. La synchro Supabase (autre origine) ne passe jamais par le SW. `updateViaCache:"none"` + rechargement automatique au changement de contrôleur (sauf pendant une saisie). **Toujours incrémenter `VERSION` quand un fichier servi change** (`build.py --bump`).

## Conception visuelle (résumé — détail dans `DESIGN.md`)

Style « Paper Wireframe Kit » (Figma) : fond papier à points, encre `#1B1B1B`, traits de 2 px, Patrick Hand, ombres « hard edge ». **Le pastel est réservé aux phases du minuteur et aux projets**, ailleurs noir/blanc/gris. Rendu voulu : unique, jamais générique ; pastel plutôt que saturé.
Règles de l'utilisatrice : **ne jamais dessiner d'être vivant** (humain ou animal) dans l'interface ni les icônes ; icônes dessinées à la main dans le style du kit ; contraste lisible malgré le pastel ; respect de `prefers-reduced-motion` ; navigation clavier complète (R recentrage, N note, Z zen, Échap quitte le zen).
Pièges déjà rencontrés : le chiffre du minuteur (`.clock`) se dimensionne en `cqw` pour ne jamais passer à la ligne (le texte secondaire est sous le cadran, `#dial-sub`) ; ne pas redessiner le formulaire de connexion pendant la saisie (clavier tablette qui se ferme → garde `syncKey`, resize sur la largeur seulement) ; les causes de décrochage incluent toujours « Autre » (`OTHER`).

## Tests

`python3 tests/smoke.py`, `python3 tests/welcome.py` (accueil) et `python3 tests/carnet.py` (carnet, page du jour, clôture) `python3 tests/stale.py` (bloc resté ouvert) et `python3 tests/confetti.py` — Playwright + Chrome. Le test de fumée vérifie : cohérence source/build, absence d'erreur JS, ajout de tâche, persistance au rechargement, démarrage d'un bloc, onglets, largeur téléphone. **Il ne couvre pas la synchro Supabase ni le hors-ligne du service worker** : pour toute modification de `sync.part.js` ou `sw.js`, ajouter un test avec un faux serveur Supabase local (REST `/rest/v1/ultradien_docs` + `/auth/v1/token`) et simuler deux appareils (deux contextes de navigateur) — les anciens scripts de ce type n'ont pas été conservés.

## Qualité d'interface — plugin Impeccable

L'interface a été auditée avec le plugin **impeccable** (pas seulement le skill) : critique, audit, relecture de fin de chantier. À chaque nouvelle fonctionnalité, rester cohérent avec cet audit (mêmes jetons, mêmes états, mêmes tailles de cible) et relancer le détecteur. À réinstaller dans Claude Code si besoin. Dossier `.impeccable/` non migré (config d'exclusions à régénérer : ombre « hard edge », `rgb(0,0,0)`, Patrick Hand et un faux positif de contraste ont été volontairement exclus, car dictés par le kit).

## Conventions de travail

- Réponses et messages d'interface en français ; code et commentaires en français comme dans la base existante.
- Pas de dépendance npm/pip pour l'appli elle-même ; `build.py` n'utilise que la bibliothèque standard.
- Pas de `alert`/`confirm` ; confirmations dans l'interface. Son seulement après une interaction (politique des navigateurs). Pas de notifications système.
- Les exemples affichés dans l'interface doivent être marqués comme exemples (aucune donnée d'usage fictive présentée comme réelle).
- Avant de livrer : build, smoke test, `--bump`, commit de `index.html` + `sw.js` ensemble.
- L'utilisatrice remplace parfois seulement `index.html` et `sw.js` sur GitHub : garder ces deux fichiers autosuffisants (le reste change rarement).
