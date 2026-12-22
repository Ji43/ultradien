import "./styles/index.css";
import { checkOpenBlock, initOpenBlock } from "./actions/open-block.js";
import { initNavigation } from "./app/navigation.js";
import { refresh, render } from "./app/render.js";
import { initShortcuts } from "./app/shortcuts.js";
import { initTicker } from "./app/ticker.js";
import { registerViews } from "./app/views.js";
import { initZen, setZen } from "./app/zen.js";
import { read } from "./lib/storage.js";
import { unlockAudio } from "./services/audio.js";
import { initSync } from "./services/sync.js";
import { initUpdates } from "./services/updates.js";
import { loadLocal, state } from "./state/store.js";
import { ui } from "./state/ui.js";
import { initBackup } from "./views/backup.js";
import { initHistory } from "./views/history.js";
import { initInstall } from "./views/install.js";
import { initNotes } from "./views/notes.js";
import { initQuickNote } from "./views/quick-note.js";
import { initTasks } from "./views/tasks.js";
import { initYear } from "./views/year.js";

/* 1. Brancher les vues et les commandes */
registerViews();
[
  initNavigation,
  initShortcuts,
  initZen,
  initQuickNote,
  initTasks,
  initNotes,
  initYear,
  initHistory,
  initBackup,
  initOpenBlock,
].forEach((init) => init());
document.addEventListener("pointerdown", unlockAudio, { once: true }); // le son n'est permis qu'après un geste

/* 2. Relire les données, puis premier affichage */
loadLocal();
checkOpenBlock();
refresh("status");
render();
if (read("ultradien.zen") && state.active) setZen(true, true);
initTicker();

/* 3. Services facultatifs : l'appli fonctionne sans eux */
initSync();
initInstall();
initUpdates();
refresh("sync");

/* Redessin seulement si la largeur change : l'ouverture du clavier virtuel ne change que la hauteur */
let timer,
  width = innerWidth;
addEventListener("resize", () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (innerWidth === width) return;
    width = innerWidth;
    refresh("quickNote");
    if (ui.tab === "hist") refresh("carnet");
  }, 200);
});
