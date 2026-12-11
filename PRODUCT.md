# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

PWA installable : une seule page HTML/CSS/JS autonome (sans framework), assemblée par `build.py` depuis `src/`, hébergée sur GitHub Pages, fonctionnant hors ligne (service worker) ; données en localStorage avec synchronisation facultative et économe vers Supabase (PC et tablette). Historique : d'abord publiée comme artifact claude.ai.

## Users

Une seule personne : gestionnaire de projet informatique dans une collectivité (Département de la Haute-Loire), qui travaille aussi sur des projets personnels (études, apprentissage du code, langue arabe). Elle l'utilise au bureau et à la maison, avec les mêmes données partout.

## Product Purpose

Appliquer la méthode de concentration décrite par Andrew Huberman : des blocs de concentration de 90 minutes au plus (pas forcément complets), dont les 5 à 10 premières minutes sont un échauffement assumé, suivis d'une défocalisation délibérée de 10 à 30 minutes sans écran. Suivre sur le long terme le temps de travail total passé sur chaque tâche. Réussite : l'utilisatrice lance un bloc sans friction, revient au focus après chaque décrochage, prend vraiment ses pauses, et voit son temps cumulé par tâche et par projet.

## Positioning

Ce n'est pas un minuteur Pomodoro à intervalles fixes : le bloc a un plafond (90 min) et non une durée imposée, l'échauffement fait partie du bloc, les décrochages se notent sans culpabilité (« je me recentre »), et la pause est une consigne de défocalisation proportionnée à l'effort, pas un simple compte à rebours.

## Operating Context

L'appli reste ouverte dans un onglet du navigateur pendant le travail ; le titre de l'onglet affiche le temps restant, l'interface s'efface. Pendant la pause, l'utilisatrice doit quitter l'écran (pas de téléphone, tâches machinales). Signal de fin : un son doux (fin d'échauffement, fin de bloc, fin de pause). Pas de notifications système.

## Capabilities and Constraints

- Tâches libres ; projets (regroupements) créés au fil de l'eau par l'utilisatrice, nombreux, jamais imposés.
- Persistance durable : rien ne se remet à zéro à la relance ; historique jour, semaine, total par tâche et par projet.
- Bloc arrêtable à tout moment sans être compté comme un échec ; plafond 90 min.
- Compteur de recentrages par bloc.
- Pause de défocalisation entre 10 et 30 min, proportionnée à la durée du bloc.
- Contraintes navigateur : pas d'alert/confirm, pas de notifications système, son seulement après une interaction ; doit rester pleinement utilisable hors ligne.

## Brand Commitments

- Couleurs pastel, choisies selon la psychologie des couleurs ; l'aspect visuel doit donner envie de travailler et ne pas paraître générique.
- Interface en français.
- Aucune illustration d'être vivant (humain ou animal) créée pour l'interface.

## Evidence on Hand

La transcription de Huberman fournie par l'utilisatrice (cycles ultradiens, échauffement 5–10 min, recentrage, défocalisation 10–30 min). Aucune donnée d'usage réelle : tout exemple affiché doit être marqué comme exemple.

## Product Principles

1. Lancer un bloc doit prendre deux gestes au plus.
2. Le décrochage fait partie de la concentration : on le note, on ne le sanctionne pas.
3. La pause est aussi importante que le bloc et se présente comme une consigne, pas comme un temps mort.
4. Les données de l'utilisatrice ne se perdent jamais.

## Accessibility & Inclusion

Contraste lisible malgré la palette pastel ; respect de prefers-reduced-motion ; navigation clavier.
