import { beginBlock, recenter } from "../actions/blocks.js";
import { setZen } from "./zen.js";
import { $ } from "../lib/dom.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";

export function initShortcuts() {
  /* Raccourcis : Espace lance un bloc, R recentre — seulement quand le focus n'est sur aucune commande */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ui.zen && !e.target.closest("input,textarea,select")) {
      e.preventDefault();
      setZen(false);
      $("#zen-btn").focus();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || ui.tab !== "focus") return;
    if (e.target !== document.body && e.target.closest("input,select,textarea,[contenteditable]")) return;
    if ((e.key === "z" || e.key === "Z") && !e.repeat && ((state.active && !ui.stale) || ui.zen)) {
      e.preventDefault();
      setZen(!ui.zen);
      return;
    }
    if ((e.key === "n" || e.key === "N") && !$("#qnote").hidden) {
      e.preventDefault();
      $("#qnote-in").focus();
      return;
    }
    if (
      e.target !== document.body &&
      e.target.closest("button,a,summary,input,select,textarea,label,[tabindex],[role=button],[contenteditable]")
    )
      return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!state.active && !state.rite && !state.review && !false) beginBlock();
    }
    if ((e.key === "r" || e.key === "R") && state.active && !ui.stale) {
      e.preventDefault();
      recenter();
    }
  });
}
