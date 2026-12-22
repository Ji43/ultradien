import { keepFocus } from "../lib/keep-focus.js";

/* Rendu : les vues s'enregistrent ici sous un nom, et le reste de l'appli demande `refresh("nom")` sans les importer.
   Les dépendances vont donc toujours dans le même sens : vues -> actions -> état. */
const views = new Map();

/* `focus: true` : la vue redessine tout son contenu, on remet le focus clavier sur l'élément équivalent */
export function registerView(name, draw, { focus = false } = {}) {
  views.set(name, focus ? keepFocus(draw) : draw);
}

export function refresh(name, ...args) {
  const draw = views.get(name);
  if (!draw) throw new Error(`Vue inconnue : ${name}`);
  return draw(...args);
}

export const render = () => refresh("all");
