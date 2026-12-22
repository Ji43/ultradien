# Ultradien — contexte pour Claude Code

Appli web personnelle de concentration (méthode ultradienne d'Andrew Huberman). Une seule personne s'en sert au bureau (PC) et à la maison (tablette Lenovo, Chrome), hors ligne comme en ligne. Interface **en français**, tutoiement, accords au masculin ou neutres. Lire `PRODUCT.md` (produit) et `DESIGN.md` (direction visuelle) avant toute modification d'interface.

## Principe produit (à ne pas casser)

- Cycle de concentration ≤ 90 min, précédé d'un échauffement de 5 à 10 min. **À la fin du cycle, le minuteur alerte et continue de compter** (« Temps dépassé ») ; seule la personne arrête le bloc, et le dépassement compte. Le bilan propose de ne garder que la durée prévue (`keepPlanned`). « Je me recentre » a été retiré à sa demande (anciens champs `recenters` ignorés) ; les causes de décrochage du bilan restent ; la pause de défocalisation (10–30 min, sans écran) est une consigne, pas un compte à rebours.
- Modes profond / léger, rituel d'entrée, son d'ambiance, budget profond quotidien, totaux par tâche et par projet, note de concentration en direct (touche N), mode zen (touche Z, seulement pendant un bloc), notes (onglet Notes). « Terminer la session » clôture en un seul clic et affiche la page du jour. La fonction « prochaine étape » a été retirée à sa demande (d'anciens champs `t.next` peuvent subsister dans les données : ignorés, ne pas les réafficher).
- Bloc resté ouvert appli fermée ou en veille : l'appli écrit un signe de vie toutes les 15 s (`ultradien.seen`, par appareil ; `S.active.dev` = appareil d'origine). À la réouverture, au-delà de 15 min de silence pendant un bloc de cet appareil, elle **demande** où l'arrêter (`beat`, `staleHTML`, `closeStale`) : à la dernière activité, à la durée prévue (profond dépassé), jusqu'à maintenant, ou ne pas l'enregistrer. Ne jamais clôturer ces blocs automatiquement (veille de tablette pendant un vrai bloc).
- Gamification douce (choisie explicitement, rien d'autre) : accueil « Tu en étais là » (tâche et dernier bloc) à la 1re ouverture du jour et « Bon retour » après 3 jours pleins sans bloc (`renderWelcome`) ; onglet **Carnet** (ids `tab-hist`/`view-hist` conservés) avec grille « année en pixels » et page du jour en tampons (`renderYear`, `dayPageHTML`), page du jour affichée aussi à la clôture de session (`renderTodayPage`). Confettis de papier (canvas, ~2 s, `confetti()`) à chaque bloc enregistré : fin de bloc profond, pause en léger, « Terminer la session » pendant un bloc léger ; jamais pour un bloc oublié rangé via la question de réouverture. Réglage par appareil (`ultradien.confetti`) ; sans choix explicite, suit `prefers-reduced-motion`. Tout est **déduit de l'historique** : ne rien écrire de nouveau dans les documents synchronisés pour ces fonctions. À venir : tampon « bloc mené à terme » (durée choisie tenue, quelle qu'elle soit), bilan de la semaine et mémoire longue. Exclus explicitement : séries/streaks, points, classements, pastille d'icône, rendez-vous d'agenda.
- Notifications (`src/services/notify.js`) : fin de cycle, 90 min en léger, fin de pause. Réglage par appareil, jamais synchronisé ; autorisation demandée une fois, au premier bloc. L'appli doit être ouverte.
- Lancer un bloc = 2 gestes au plus. **Les données ne se perdent jamais** : toute suppression doit se refléter dans les stats, toute fusion de synchro doit être sans perte.
- **Doit marcher hors ligne en toute circonstance.** Le réseau n'est qu'un bonus.

## Architecture

Vite + modules JavaScript sans framework, PWA. **Lire `docs/ARCHITECTURE.md`** avant de toucher au code. L'essentiel :

- Dépendances dans un seul sens : `views → actions → state → lib` (ESLint refuse les cycles). Une action n'importe jamais une vue : elle appelle `render()` ou `refresh("nom")`. Vues déclarées dans `src/app/views.js`.
- `npm run dev` pour travailler, `npm run check` avant de livrer. `dist/` n'est jamais commité.
- **Un push sur `main` met en ligne** (`.github/workflows/site.yml`), si les vérifications passent. Hébergement GitHub Pages, dépôt `Ji43/ultradien`.
- La version « artifact claude.ai », la version en un seul fichier et `build.py` ont été abandonnés (décembre 2026).

## Données et synchro

- État local : `localStorage["ultradien.v1"]` = `{S, LOGS, NOTES}` (`src/state/store.js`). Clés historiques, ne pas les renommer. Autres clés : `ultradien.session|dirty|lastSync|known|zen|updated|welcome|seen|device`.
- Trois sortes de documents, identiques en local et en base : `state` (projets, tâches, réglages, séance active, tombstones `S.deleted`), `notes` (`{items:[{id,text,at,taskId,sid,done,upd}|{id,del:true}]}`), `log-YYYY-MM` (sessions du mois). `persist(docId)` écrit en local puis signale le document « sale » à la synchro.
- Fusion sans perte : listes par `id`, la plus récente `upd` gagne (`mergeSessions`, `mergeNotes`, `mergeById`) ; les suppressions passent par des **tombstones** (`S.deleted.{t,p,s}`, `{id,del:true}` pour les notes) pour qu'une suppression se propage sans ressusciter ailleurs. Toute évolution du modèle doit rester compatible avec les données déjà stockées (`normalize()` dans `store.js`).
- Supabase (table `ultradien_docs`, RLS par utilisateur, voir `supabase/schema.sql` et `docs/SUPABASE.md`) : synchro **économe, sans polling** — GET des seules têtes `?select=id,updated_at`, téléchargement des seuls documents modifiés (table `known` en localStorage), envoi des documents « sales » 30 s après un changement, au passage en arrière-plan (`visibilitychange`) et à `pagehide`. Ne pas réintroduire de `setInterval` de synchro (demande explicite).
- `.env` (versionné, c'est voulu) contient l'URL Supabase et la clé **publique** (`sb_publishable_…`), protégée par la RLS. Ne jamais y mettre de clé secrète (`service_role`, `sb_secret_…`).

## Service worker

Fabriqué par vite-plugin-pwa (`vite.config.js`) : tous les fichiers en cache, empreinte par fichier, aucun numéro de version à gérer. Ne pas changer l'adresse `sw.js`. Enregistrement et rechargement automatique (sauf pendant une saisie) dans `src/services/updates.js`. La synchro Supabase ne passe jamais par le service worker.

## Conception visuelle (résumé — détail dans `DESIGN.md`)

Style « Paper Wireframe Kit » (Figma) : fond papier à points, encre `#1B1B1B`, traits de 2 px, Patrick Hand, ombres « hard edge ». **Le pastel est réservé aux phases du minuteur et aux projets**, ailleurs noir/blanc/gris. Rendu voulu : unique, jamais générique ; pastel plutôt que saturé.
Règles non négociables : **ne jamais dessiner d'être vivant** (humain ou animal) dans l'interface ni les icônes ; icônes dessinées à la main dans le style du kit ; contraste lisible malgré le pastel ; respect de `prefers-reduced-motion` ; navigation clavier complète (N note, Z zen, Échap quitte le zen).
Pièges déjà rencontrés : le chiffre du minuteur (`.clock`) se dimensionne en `cqw` pour ne jamais passer à la ligne (le texte secondaire est sous le cadran, `#dial-sub`) ; ne pas redessiner le formulaire de connexion pendant la saisie (clavier tablette qui se ferme → garde `syncKey`, resize sur la largeur seulement) ; les causes de décrochage incluent toujours « Autre » (`OTHER`).

## Tests

- `npm test` : fonctions pures (fusion, rythme, dates).
- `npm run test:e2e` : parcours Playwright sur l'appli construite (lancer `npm run build` avant). Couvre blocs, bloc oublié, carnet, accueil, confettis, export/import, **synchro entre deux appareils** (faux Supabase en mémoire) et **hors ligne**. `CHROME=/usr/bin/google-chrome` pour utiliser un navigateur déjà installé.
- Les tests bloquent toute requête extérieure : ils ne touchent jamais la vraie base.

## Qualité d'interface

À chaque nouvelle fonctionnalité, rester cohérent avec l'existant : mêmes jetons, mêmes états, mêmes tailles de cible. Vérifier le rendu sur PC, tablette et téléphone. Choix volontaires, dictés par le kit, à ne pas « corriger » : ombres « hard edge », noir pur des ombres, police Patrick Hand.

## Conventions de travail

- Réponses et messages d'interface en français ; code et commentaires en français comme dans la base existante.
- Aucune dépendance embarquée dans l'appli ; npm ne sert qu'aux outils de développement.
- Pas de `alert`/`confirm` ; confirmations dans l'interface. Son seulement après une interaction (politique des navigateurs).
- Les exemples affichés dans l'interface doivent être marqués comme exemples (aucune donnée d'usage fictive présentée comme réelle).
- Avant de livrer : `npm run check`.
- Cap : devenir une appli **partageable publiquement**. Éviter tout nouveau contenu propre à une seule personne dans le code.
