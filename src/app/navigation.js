import { refresh } from "./render.js";
import { $, smooth } from "../lib/dom.js";
import { ui } from "../state/ui.js";

/* Onglets : modèle WAI-ARIA (flèches, Début, Fin) */
export const TABS = ["focus", "notes", "hist"];

export function showTab(t, focus) {
  ui.tab = t;
  for (const k of TABS) {
    const b = $("#tab-" + k),
      on = k === t;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
    $("#view-" + k).hidden = !on;
  }
  if (t === "hist") refresh("carnet");
  if (t === "notes") refresh("notes");
  refresh("quickNote");
  if (focus) $("#tab-" + t).focus();
}

export function initNavigation() {
  for (const k of TABS) $("#tab-" + k).onclick = () => showTab(k);
  $(".tabs").onkeydown = (e) => {
    const i = TABS.indexOf(ui.tab);
    const j =
      e.key === "ArrowRight"
        ? (i + 1) % TABS.length
        : e.key === "ArrowLeft"
          ? (i + TABS.length - 1) % TABS.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? TABS.length - 1
              : -1;
    if (j >= 0) {
      e.preventDefault();
      showTab(TABS[j], true);
    }
  };
  $("#status").onclick = () => {
    showTab("hist");
    const acc = $("#backup-acc");
    acc.open = true;
    acc.scrollIntoView({ behavior: smooth(), block: "start" });
  };
}
