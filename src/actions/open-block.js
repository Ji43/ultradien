import { render } from "../app/render.js";
import { setZen } from "../app/zen.js";
import { MIN } from "../constants.js";
import { formatDuration } from "../lib/time.js";
import { ambient } from "../services/audio.js";
import { DEVICE } from "../state/device.js";
import { addSession, saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { toast } from "../ui/toast.js";

/* Bloc resté ouvert pendant que l'appli était fermée ou en veille.
   L'appli note toutes les 15 s qu'elle est ouverte (par appareil). À la réouverture, si elle s'est tue plus de 15 min
   pendant un bloc lancé sur cet appareil, on demande où l'arrêter au lieu de compter des heures fantômes. */
export const SEEN_KEY = "ultradien.seen",
  STALE_MS = 15 * MIN;

export let seenWritten = 0;

export function writeSeen() {
  if (ui.stale) return;
  seenWritten = Date.now();
  try {
    localStorage.setItem(SEEN_KEY, String(seenWritten));
  } catch (e) {}
}

export function checkOpenBlock() {
  const a = state.active,
    now = Date.now();
  if (!a) {
    ui.stale = null;
  } else if (!ui.stale && (!a.dev || a.dev === DEVICE)) {
    let seen = 0;
    try {
      seen = +localStorage.getItem(SEEN_KEY) || 0;
    } catch (e) {}
    if (seen && seen >= a.start && now - seen > STALE_MS) {
      ui.stale = { at: seen };
      if (ui.zen) setZen(false, true);
      render();
    }
  }
  if (!ui.stale && (now - seenWritten > 15000 || (a && seenWritten < a.start))) writeSeen();
}

export function staleEnds() {
  const a = state.active,
    capEnd = a.light ? Infinity : a.start + a.cap * MIN;
  return { at: Math.min(ui.stale.at, capEnd), now: Math.min(Date.now(), capEnd), full: Date.now() >= capEnd };
}

export function closeStale(which) {
  const a = state.active;
  if (!a || !ui.stale) {
    ui.stale = null;
    render();
    return;
  }
  const e = staleEnds();
  ui.stale = null;
  state.active = null;
  state.chain = null;
  ambient.stop();
  if (which) {
    const end = e[which],
      ms = end - a.start;
    if (ms >= MIN) {
      addSession(
        a.light
          ? { id: a.id, taskId: a.taskId, start: a.start, end, ms, recenters: a.recenters.length, mode: "light" }
          : {
              id: a.id,
              taskId: a.taskId,
              start: a.start,
              end,
              ms,
              recenters: a.recenters.length,
              cap: a.cap,
              mode: "deep",
              chained: (a.base || 0) > 0,
            },
      );
      toast(`Bloc enregistré : ${formatDuration(ms)}.`);
    } else toast("Moins d'une minute : bloc non enregistré.");
  } else toast("Bloc non enregistré.");
  writeSeen();
  saveState();
  render();
}

export function initOpenBlock() {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) writeSeen();
  });
  addEventListener("pagehide", writeSeen);
}
