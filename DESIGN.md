---
name: Ultradien
description: Appli de concentration en blocs ultradiens, dessinée comme une maquette papier (Paper Wireframe Kit), le pastel réservé au minuteur et aux projets.
colors:
  papier: "#FFFFFF"
  gris-1: "#EEEEEE"
  gris-2: "#D8D8D8"
  gris-3: "#B4B4B4"
  gris-5: "#696969"
  encre: "#1B1B1B"
  point-de-trame: "#E5E5E5"
  echauffement: "#FFDE75"
  concentration: "#A9C6F1"
  concentration-survol: "#97B9EC"
  concentration-clair: "#EDF4FF"
  pause: "#A5EBD9"
  pause-survol: "#8FE3CE"
  pause-clair: "#DAFCF3"
  pause-accent: "#37D4AD"
  recentrage: "#F4B9F5"
  recentrage-survol: "#EFA6F0"
  leger: "#FDC79F"
  projet-lavande: "#C9B8E6"
  projet-beurre: "#FFDE75"
  projet-aqua: "#A2E7E7"
  projet-mauve: "#F4B9F5"
  projet-pistache: "#D7EC97"
  projet-sable: "#93CCD9"
  danger: "#C8204A"
  nuit-papier: "#1B1B1B"
  nuit-creux: "#333333"
  nuit-encre: "#FFFFFF"
  nuit-encre-douce: "#B4B4B4"
  nuit-gris: "#454545"
  nuit-filet: "#696969"
  nuit-trame: "#2C2C2C"
  nuit-concentration-clair: "#22293A"
  nuit-pause-clair: "#1F3631"
  nuit-danger: "#FF8FA8"
typography:
  display:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "clamp(48px, 12vw, 64px)"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "tnum"
  h1:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1
  h2:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "28px"
    fontWeight: 400
    lineHeight: 1.2
  h3:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: "30px"
  body-lg:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "22px"
    fontWeight: 400
    lineHeight: "28px"
  body:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: "24px"
  caption:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "22px"
  tiny:
    fontFamily: "Patrick Hand, Segoe Print, Comic Neue, Bradley Hand, cursive"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "18px"
rounded:
  r: "8px"
  r-s: "6px"
  pill: "32px"
  toggle: "44px"
  kbd: "4px"
  bar: "40px"
spacing:
  gap: "clamp(16px, 2.4vw, 28px)"
  hit: "36px"
  hit-tactile: "44px"
  trame: "24px"
components:
  button-primary:
    backgroundColor: "{colors.concentration}"
    textColor: "{colors.encre}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
    height: "52px"
  button-primary-hover:
    backgroundColor: "{colors.concentration-survol}"
  button-recentrage:
    backgroundColor: "{colors.recentrage}"
    textColor: "{colors.encre}"
  button-recentrage-hover:
    backgroundColor: "{colors.recentrage-survol}"
  button-pause:
    backgroundColor: "{colors.pause}"
    textColor: "{colors.encre}"
  button-pause-hover:
    backgroundColor: "{colors.pause-survol}"
  button-solid:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.papier}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
    height: "52px"
  button-outline:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.encre}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
    height: "52px"
  button-medium:
    typography: "{typography.body}"
    rounded: "{rounded.r-s}"
    padding: "8px 16px"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.encre}"
    typography: "{typography.body}"
    rounded: "{rounded.r-s}"
    padding: "8px 16px"
    height: "44px"
  button-small-outline:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.encre}"
    typography: "{typography.caption}"
    rounded: "{rounded.r-s}"
    padding: "5px 12px"
    height: "{spacing.hit}"
  button-armed:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.papier}"
  tab:
    textColor: "{colors.gris-5}"
    typography: "{typography.body}"
    padding: "12px 14px 13px"
  tab-active:
    textColor: "{colors.encre}"
  chip:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.encre}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "4px 12px 6px"
    height: "{spacing.hit}"
  chip-active:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.papier}"
  chip-tag:
    rounded: "{rounded.r}"
  cause-tag:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.encre}"
    typography: "{typography.tiny}"
    rounded: "{rounded.r}"
    padding: "1px 8px 2px"
  level-0:
    backgroundColor: "transparent"
    textColor: "{colors.gris-5}"
    typography: "{typography.tiny}"
    rounded: "{rounded.r}"
    padding: "1px 8px 2px"
  level-1:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.encre}"
  level-2:
    backgroundColor: "{colors.gris-1}"
    textColor: "{colors.encre}"
  level-3:
    backgroundColor: "{colors.gris-2}"
    textColor: "{colors.encre}"
  level-4:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.papier}"
  text-badge:
    backgroundColor: "{colors.leger}"
    textColor: "{colors.encre}"
    typography: "{typography.tiny}"
    rounded: "{rounded.r}"
    padding: "1px 6px 2px"
  phase-label:
    backgroundColor: "{colors.concentration}"
    textColor: "{colors.encre}"
    typography: "{typography.caption}"
    rounded: "{rounded.r}"
    padding: "3px 10px 5px"
  input:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.encre}"
    typography: "{typography.body}"
    rounded: "{rounded.r}"
    padding: "12px 16px"
    height: "48px"
  toggle:
    backgroundColor: "{colors.gris-2}"
    rounded: "{rounded.toggle}"
    width: "46px"
    height: "28px"
  toggle-on:
    backgroundColor: "{colors.encre}"
  accordion:
    backgroundColor: "{colors.papier}"
    typography: "{typography.body-lg}"
    rounded: "{rounded.r}"
    padding: "14px 16px"
  accordion-open:
    backgroundColor: "{colors.gris-1}"
  stat-card:
    backgroundColor: "{colors.papier}"
    rounded: "{rounded.r}"
    padding: "14px 16px 16px"
  stat-card-main:
    backgroundColor: "{colors.concentration-clair}"
  task-current:
    backgroundColor: "{colors.concentration-clair}"
    rounded: "{rounded.r}"
    padding: "10px 10px 12px 14px"
  callout:
    backgroundColor: "{colors.pause-clair}"
    rounded: "{rounded.r}"
    padding: "16px 20px 18px"
  toast:
    backgroundColor: "{colors.encre}"
    textColor: "{colors.papier}"
    typography: "{typography.caption}"
    rounded: "{rounded.r}"
    padding: "10px 16px"
  progress-bar:
    backgroundColor: "{colors.gris-1}"
    rounded: "{rounded.bar}"
    height: "10px"
  status-pill:
    backgroundColor: "{colors.papier}"
    textColor: "{colors.encre}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "5px 14px 5px 10px"
    height: "{spacing.hit}"
  status-dot-local:
    backgroundColor: "{colors.papier}"
    size: "12px"
  status-dot-pending:
    backgroundColor: "{colors.gris-2}"
  status-dot-synced:
    backgroundColor: "{colors.encre}"
  status-dot-failure:
    backgroundColor: "{colors.danger}"
---

# Design System: Ultradien

## Overview

**Creative North Star: "Paper Wireframe Kit"**

Le système suit le Paper Wireframe Kit (Figma, communauté). Les valeurs sont relevées sur ses composants : encre #1B1B1B, échelle de gris du kit, trait de 2 px, rayons de 6 à 8 px (pilules à 32 px), ombres « small » et « hard edge », police Patrick Hand de 14 à 34 px pour l'interface, jusqu'à 64 px pour le minuteur. Le papier est pointé sur une trame de 24 px.

L'interface est une maquette en noir et blanc. La couleur ne sert qu'à deux choses : dire où en est le minuteur (phase) et reconnaître un projet. Tout le reste, y compris les niveaux de concentration, s'exprime par la densité d'encre.

**Key Characteristics:**
- Trait encre de 2 px partout, papier pointé, une seule graisse.
- Pastel réservé au minuteur et aux projets ; les autres actions en contour, aplat encre ou texte.
- Survol par soulèvement ou soulignement, jamais par aplat gris, et seulement à la souris.
- Listes et journaux séparés par des filets, sans cadres.

## Colors

Tout est en noir et blanc sauf l'essentiel. Les couleurs d'accent du kit, adoucies en pastel, marquent les phases du minuteur : jaune pour l'échauffement, bleu pour la concentration, vert d'eau pour la pause, rose pour le recentrage, orange pour le mode léger. Ces pastels colorent le cadran, le libellé de phase (gris 2 quand aucune phase n'est active) et les seuls boutons pleins de l'appli, ceux du minuteur, qui foncent d'un cran au survol. Les teintes claires du kit servent de fonds : bleu clair pour la tâche en cours et le premier chiffre clé, vert d'eau clair pour l'encadré de pause (cerclé de son accent). Chaque projet a un seul pastel, utilisé pour sa pastille, ses barres de progression (cerclées d'encre) et le graphique ; « sans projet » prend le gris 2. Le surlignage de sélection est jaune échauffement.

### Named Rules

**La règle des pastels du minuteur.** Un aplat pastel désigne une phase du minuteur ou un projet, rien d'autre. Les autres actions sont Outline (papier + trait encre), Solid (aplat encre) ou Ghost (texte seul).

**La règle de la densité d'encre.** Les niveaux de concentration se lisent par la quantité d'encre : non noté en pointillé gris, puis pointillé encre, gris 1, gris 2, et aplat encre pour le niveau le plus haut. Jamais les couleurs des phases.

**La règle du point d'état.** La pastille de la pilule d'état est creuse (papier) pour « enregistré sur cet appareil » ou « non connecté », grise (gris 2) pour une synchro en cours ou en attente, pleine d'encre pour « synchronisé », rouge danger pour un échec.

## Typography

**Display Font:** Patrick Hand (avec Segoe Print, Comic Neue, Bradley Hand, cursive)
**Body Font:** Patrick Hand, la même

Patrick Hand partout, embarquée dans le fichier pour fonctionner hors ligne. Une seule graisse (400) : la hiérarchie se fait par la taille, jamais par le gras. Chiffres tabulaires pour les durées ; au minuteur, chaque chiffre occupe une case fixe de 0,56 em pour que l'heure ne bouge pas. Sur écran tactile, les plus petits libellés (temps de semaine, étiquettes de cause, niveaux) passent de 14 à 16 px.

## Layout

Conteneur de 1180 px au plus, espacement de base fluide (`gap`). Onglet Concentration : deux colonnes (minuteur | tâches) au-dessus de 900 px, une seule en dessous ; sous 620 px les onglets passent sur leur propre ligne avec la pilule d'état dessous.

Pendant un bloc, l'interface s'efface : la liste des tâches et les réglages passent à 32 % d'opacité et reviennent à 100 % au focus clavier ou au survol.

L'Historique se lit de haut en bas, combien → sur quoi → pourquoi → sauvegarde : les trois cartes « En bref », le graphique « Cette semaine » (barres par projet et ligne pointillée du budget profond quotidien), le tableau « Sur quoi » dont chaque projet se déplie en tâches, le « Journal de concentration » filtrable par niveau et par cause, puis l'accordéon « Sauvegarde et synchronisation », fermé par défaut. Chaque section ouvre sur un titre 28 px souligné d'un trait encre 2 px.

Les réglages s'empilent, libellé au-dessus du contrôle, séparés par des filets gris 1. Les rangées de sauvegarde mettent le texte à gauche et le bouton à droite (empilés sous 640 px).

Cibles : 36 px à la souris (`hit`), 44 px sous `pointer: coarse` (`hit-tactile`) ; les boutons moyens font toujours au moins 44 px.

## Elevation & Depth

Papier plat. Deux ombres du kit seulement : « small » (diffuse) pour les cartes posées (accordéons, chiffres clés, notification) et « hard edge » (bord net, 16 % d'opacité) pour ce qui se soulève : boutons pleins, tâche en cours, encadré de pause, et tout élément cerclé au survol. Au clic, le bouton plein descend de 3 px et son ombre tombe à 1 px.

**La règle du soulèvement.** Au survol, un élément cerclé monte de 1 px et prend l'ombre hard edge ; un élément sans trait se souligne. Ces survols n'existent que sous `hover: hover`, pour ne pas rester collés après un toucher.

## Components

Les boutons, onglets, pilules de filtre, étiquettes, interrupteur, réglages repliables, encadrés, notifications et barres de progression reprennent les composants du même nom dans le kit.

- **Boutons.** Large (22 px, rayon 8, 52 px) pour le minuteur, moyen (18 px, rayon 6) ailleurs. Plein pastel au minuteur ; Solid encre pour l'action qui clôt (« Clore la session ») ; Outline pour le reste ; Ghost souligné au survol pour Annuler. Désactivé : trait pointillé gris 3, texte gris 5.
- **Confirmation armée.** Une action destructive demande un second clic : le bouton s'inverse (aplat encre, texte papier) pendant 5 s.
- **Pilules et étiquettes.** Filtres en pilule 32 px, actif = aplat encre. Les causes de décrochage sont des étiquettes au rayon 8 (même trait, même inversion) ; dans le journal, elles deviennent de petites étiquettes inertes 14 px.
- **Champs.** Trait 2 px, rayon 8, 48 px ; focus clavier = contour encre 2 px décalé de 2 px (3 px pour les autres éléments).
- **Tâches.** Rangées sans cadre ; la tâche en cours prend fond bleu clair, trait encre et ombre hard edge. Barre de progression 10 px cerclée d'encre au pastel du projet.
- **Journal.** Une ligne par bloc, séparées par des filets gris 2 sous un trait encre ; méta en gris 5, puis le niveau, les causes et la note.
- **Pilule d'état.** Pilule cerclée en haut à droite, pastille d'état et chevron ; elle ouvre l'accordéon de sauvegarde.

Le cadran est propre à l'appli : un anneau gris comme une barre de progression, surligné au pastel de la phase, avec des graduations à l'encre. Ses deux bords sont tracés à main levée (léger tremblé), l'échauffement prévu est hachuré à l'encre et chaque recentrage est planté comme un petit drapeau rose. Le curseur reprend le bouton rond de l'interrupteur du kit. Le graphique de la semaine reprend le même vocabulaire : barres au pastel du projet, hachurées finement, cerclées d'encre 2 px, rayon 4 px, et le budget profond tracé en pointillé encre.

## Dark theme

Le thème sombre inverse l'échelle de gris (papier #1B1B1B, creux #333333, encre blanche, filets #696969, trame #2C2C2C). Les pastels d'aplat sont conservés, mais les fonds clairs passent à des teintes sombres (concentration #22293A, pause #1F3631), les ombres se durcissent (small à 50 %, hard edge à 60 % de noir) et le rouge de danger s'éclaircit (#FF8FA8). Dans les deux thèmes, le libellé de phase et les boutons pleins gardent l'encre #1B1B1B sur leur pastel ; la notification s'inverse avec le thème (aplat encre, texte papier), donc blanche sur fond sombre. Le jour courant du graphique est souligné, la police n'ayant qu'une graisse.

## Do's and Don'ts

### Do:
- **Do** réserver les aplats pastel au minuteur et aux projets.
- **Do** soulever (1 px + hard edge) ou souligner au survol, sous `hover: hover` seulement.
- **Do** séparer les rangées par des filets plutôt que par des cadres.
- **Do** garantir 44 px de cible sous `pointer: coarse`.

### Don't:
- **Don't** utiliser un aplat gris comme état de survol.
- **Don't** coder un niveau de concentration avec une couleur de phase.
- **Don't** utiliser le gras : une seule graisse, la taille fait la hiérarchie.
