import { endBlock, startBlock, takePause } from "../actions/blocks.js";
import { checkOpenBlock } from "../actions/open-block.js";
import { refresh, render } from "./render.js";
import { MIN, RITE_MS } from "../constants.js";
import { chime } from "../services/audio.js";
import { saveLocal, saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";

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
    if (el >= state.active.cap * MIN) {
      endBlock(true);
      return;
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
      saveState();
      refresh("controls");
    }
    refresh("dial");
  }
}

/* Une seconde de vie : avance le minuteur, déclenche les fins de phase */
export function initTicker() {
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      tick();
      refresh("welcome");
    }
  });
}
