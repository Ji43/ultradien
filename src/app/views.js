import { setZen } from "./zen.js";
import { refresh, registerView } from "./render.js";
import { $ } from "../lib/dom.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { renderControls } from "../views/controls.js";
import { renderTodayPage } from "../views/day-page.js";
import { renderDial } from "../views/dial.js";
import { renderHistory } from "../views/history.js";
import { renderNotes } from "../views/notes.js";
import { renderQuickNote } from "../views/quick-note.js";
import { renderSettings } from "../views/settings.js";
import { renderStatus } from "../views/status.js";
import { renderSyncPanel } from "../views/sync-panel.js";
import { renderPicker, renderProjectSelect, renderTasks } from "../views/tasks.js";
import { renderWelcome } from "../views/welcome.js";
import { renderYear } from "../views/year.js";

function renderAll() {
  $("#zen-btn").hidden = !state.active || !!ui.stale;
  if (ui.zen && !state.active) setZen(false, true);
  for (const view of ["welcome", "picker", "dial", "todayPage", "controls", "tasks", "projectSelect", "notes"]) refresh(view);
  if (ui.tab === "hist") refresh("carnet");
}

/* Table de toutes les vues : c'est le point d'entrée pour en ajouter une */
export function registerViews() {
  registerView("all", renderAll, { focus: true });
  registerView("status", renderStatus);
  // Concentration
  registerView("welcome", renderWelcome);
  registerView("picker", renderPicker);
  registerView("dial", renderDial);
  registerView("controls", renderControls, { focus: true });
  registerView("settings", renderSettings);
  registerView("quickNote", renderQuickNote);
  registerView("todayPage", renderTodayPage);
  registerView("tasks", renderTasks, { focus: true });
  registerView("projectSelect", renderProjectSelect);
  // Notes
  registerView("notes", renderNotes, { focus: true });
  // Carnet
  registerView(
    "carnet",
    () => {
      refresh("year");
      renderHistory();
      refresh("sync");
    },
    { focus: true },
  );
  registerView("year", renderYear);
  registerView("sync", renderSyncPanel);
}
