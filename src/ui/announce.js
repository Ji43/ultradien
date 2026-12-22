import { $ } from "../lib/dom.js";

/* Annonce pour les lecteurs d'écran (région polie partagée avec les changements de phase) */
export function announce(msg) {
  const l = $("#live");
  if (!l) return;
  l.textContent = "";
  requestAnimationFrame(() => {
    l.textContent = msg;
  });
}
