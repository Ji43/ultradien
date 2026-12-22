import { startBlock, takePause } from "../actions/blocks.js";
import { checkOpenBlock } from "../actions/open-block.js";
import { refresh, render } from "./render.js";
import { MIN, RITE_MS } from "../constants.js";
import { formatDuration } from "../lib/time.js";
import { chime } from "../services/audio.js";
import { notify } from "../services/notify.js";
import { DEVICE } from "../state/device.js";
import { saveLocal, saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";

/* Un bloc lancé sur un autre appareil n'alerte que là-bas */
const here = (block) => !block.dev || block.dev === DEVICE;

export function tick() {
  checkOpenBlock();
  if (ui.stale) {
    refresh("dial");
    return;
  }
  if (state.rite) {
    if (Date.now() - state.rite.start >= RITE_MS) {
      chime("warm");
      startBlock();
      return;
    }
    refresh("dial");
    return;
  }
  if (
    state.review &&
    Date.now() - state.review.end > 5 * MIN &&
    !(document.activeElement && document.activeElement.closest("#controls input"))
  ) {
    takePause();
    return;
  }
  if (state.dayEnd && state.dayEnd.at < new Date().setHours(0, 0, 0, 0)) {
    state.dayEnd = null;
    saveState();
    render();
    return;
  }
  if (state.active && state.active.light) {
    const el = Date.now() - state.active.start;
    if (!state.active.longChimed && el >= 90 * MIN) {
      state.active.longChimed = true;
      chime("end");
      if (here(state.active)) notify("90 min de travail léger", "Le chrono continue. Pense à faire une vraie pause.");
      saveLocal();
    }
    refresh("dial");
    return;
  }
  if (state.active) {
    const el = Date.now() - state.active.start;
    if (!state.active.warmChimed && el >= state.active.warm * MIN) {
      state.active.warmChimed = true;
      chime("warm");
      saveLocal();
    }
    if (!state.active.capChimed && el >= state.active.cap * MIN) {
      state.active.capChimed = true;
      chime("end");
      if (here(state.active))
        notify(
          "Cycle terminé",
          `${formatDuration(state.active.cap * MIN)} de concentration. Le minuteur continue jusqu'à ce que tu l'arrêtes.`,
        );
      saveLocal();
    }
    refresh("dial");
  } else if (state.pause) {
    if (Date.now() - state.pause.start >= (state.pause.minutes + 60) * MIN) {
      state.pause = null;
      saveState();
      render();
      return;
    }
    if (Date.now() - state.pause.start >= state.pause.minutes * MIN && !state.pause.chimed) {
      state.pause.chimed = true;
      chime("rest");
      notify("Pause terminée", "Prêt pour un nouveau bloc ?");
      saveState();
      refresh("controls");
    }
    refresh("dial");
  }
}

/* Une seconde de vie : avance le minuteur, déclenche les fins de phase */
export function initTicker() {
  setInterval(tick, 1000);
  // Fenêtre cachée : le worker garde le rythme, pour que l'alerte parte à l'heure
  try {
    const heartbeat = new Worker(new URL("./heartbeat.worker.js", import.meta.url), { type: "module" });
    heartbeat.onmessage = () => document.hidden && tick();
  } catch {
    /* sans worker, l'alerte peut avoir jusqu'à une minute de retard */
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      tick();
      refresh("welcome");
    }
  });
}
