import { refresh, render } from "../app/render.js";
import { setZen } from "../app/zen.js";
import { MIN, SERIES_MAX } from "../constants.js";
import { canChain, flowBreak, pauseMinutes } from "../domain/rhythm.js";
import { $ } from "../lib/dom.js";
import { uid } from "../lib/ids.js";
import { dayKey, formatDuration, monthKey } from "../lib/time.js";
import { ambient, chime, unlockAudio } from "../services/audio.js";
import { DEVICE } from "../state/device.js";
import { seriesMs } from "../state/selectors.js";
import { addSession, persist, purgeDeleted, saveState, state } from "../state/store.js";
import { fresh, ui } from "../state/ui.js";
import { confetti } from "../ui/confetti.js";
import { toast } from "../ui/toast.js";

export function deleteSession(id) {
  state.deleted.s.push(id);
  const changed = purgeDeleted();
  saveState();
  for (const k of changed) persist(k);
}

export function setMode(m) {
  state.mode = m;
  saveState();
  refresh("dial");
  refresh("controls");
}

export function startLight() {
  state.pause = null;
  state.rite = null;
  state.review = null;
  state.chain = null;
  state.dayEnd = null;
  state.active = {
    id: uid(),
    taskId: state.currentTaskId,
    start: Date.now(),
    light: true,
    cap: 0,
    warm: 0,
    base: 0,
    recenters: [],
    longChimed: false,
    dev: DEVICE,
  };
  ambient.blockStart();
  saveState();
  render();
}

export function lightPause() {
  const a = state.active;
  if (!a || !a.light) return;
  const end = Date.now(),
    ms = end - a.start;
  state.active = null;
  ambient.stop();
  if (ms < MIN) {
    toast("Moins d'une minute : non enregistré.");
    saveState();
    render();
    return;
  }
  addSession({ id: a.id, taskId: a.taskId, start: a.start, end, ms, recenters: a.recenters.length, mode: "light" });
  const mins = flowBreak(ms);
  state.pause = {
    start: end,
    minutes: mins,
    chimed: false,
    light: true,
    rev: { sid: a.id, month: monthKey(a.start), rating: null },
  };
  setZen(false, true);
  saveState();
  render();
  confetti();
  toast(`${formatDuration(ms)} de travail léger : pause de ${mins} min, calculée sur ton temps.`);
}

export function endDay() {
  const a = state.active;
  if (a && a.light) {
    const end = Date.now(),
      ms = end - a.start;
    if (ms >= MIN) {
      addSession({ id: a.id, taskId: a.taskId, start: a.start, end, ms, recenters: a.recenters.length, mode: "light" });
      ui.party = true;
    }
  } else if (a) {
    const end = Math.min(Date.now(), a.start + a.cap * MIN),
      ms = end - a.start;
    if (ms >= MIN) {
      addSession({
        id: a.id,
        taskId: a.taskId,
        start: a.start,
        end,
        ms,
        recenters: a.recenters.length,
        cap: a.cap,
        mode: "deep",
        chained: (a.base || 0) > 0,
      });
      ui.party = true;
    }
  }
  state.active = null;
  state.rite = null;
  state.review = null;
  state.pause = null;
  state.chain = null;
  ambient.stop();
  state.dayEnd = { at: Date.now(), closed: true };
  ui.stampAnim = dayKey(Date.now());
  setZen(false, true);
  saveState();
  render();
  if (ui.party) {
    ui.party = false;
    confetti();
  }
  toast("Session close.");
}

export function beginBlock() {
  if (!state.currentTaskId) {
    toast("Choisis ou crée d'abord une tâche.");
    $("#add-name").focus();
    return;
  }
  unlockAudio();
  state.dayEnd = null;
  if (state.mode === "light") return startLight();
  if (state.settings.ritual !== false && !state.chain) {
    state.pause = null;
    state.review = null;
    state.rite = { start: Date.now() };
    saveState();
    render();
    return;
  }
  startBlock();
}

export function startBlock() {
  if (!state.currentTaskId) return;
  unlockAudio();
  const base = seriesMs(),
    left = Math.floor(SERIES_MAX - base / MIN);
  const cap = Math.max(1, Math.min(state.settings.cap, left));
  const warm = base > 0 || cap <= 15 ? 0 : Math.min(state.settings.warm, Math.floor(cap / 3));
  state.pause = null;
  state.rite = null;
  state.review = null;
  state.active = {
    id: uid(),
    taskId: state.currentTaskId,
    start: Date.now(),
    cap,
    warm,
    base,
    recenters: [],
    warmChimed: false,
    dev: DEVICE,
  };
  ambient.blockStart();
  saveState();
  render();
}

export function recenter() {
  if (!state.active) return;
  state.active.recenters.push(Date.now() - state.active.start);
  fresh.pin = state.active.recenters.length;
  saveState();
  refresh("dial");
  refresh("controls");
  toast(`Recentrage ${state.active.recenters.length} : une épingle de plus, reviens au fil.`);
}

export function endBlock(auto = false) {
  const a = state.active;
  if (!a) return;
  const end = Math.min(Date.now(), a.start + a.cap * MIN),
    ms = end - a.start;
  state.active = null;
  ambient.stop();
  if (ms < MIN) {
    toast("Bloc de moins d'une minute : non enregistré.");
    saveState();
    render();
    return;
  }
  const sess = {
    id: a.id,
    taskId: a.taskId,
    start: a.start,
    end,
    ms,
    recenters: a.recenters.length,
    cap: a.cap,
    chained: (a.base || 0) > 0,
    mode: "deep",
  };
  addSession(sess);
  ui.party = true;
  const total = (a.base || 0) + ms;
  state.chain = { ms: total };
  state.review = { sid: a.id, month: monthKey(a.start), ms, total, end, auto, rating: null };
  setZen(false, true);
  if (auto) chime("end");
  saveState();
  render();
  if (ui.party) {
    ui.party = false;
    confetti();
  }
}

export function discardReview() {
  const r = state.review;
  if (!r) return;
  deleteSession(r.sid);
  const left = (state.chain ? state.chain.ms : 0) - r.ms;
  state.chain = left > 0 ? { ms: left } : null;
  state.review = null;
  saveState();
  render();
  toast("Bloc supprimé : il ne compte plus dans tes statistiques.");
}

export function chainNext() {
  if (!canChain(state.review)) return;
  startBlock();
}

export function takePause() {
  const r = state.review,
    total = r ? r.total : seriesMs();
  state.pause = { start: r ? r.end : Date.now(), minutes: pauseMinutes(total), chimed: false };
  state.review = null;
  state.chain = null;
  saveState();
  render();
}

export function cancelBlock() {
  state.active = null;
  ambient.stop();
  saveState();
  render();
  toast("Bloc annulé, rien n'a été enregistré.");
}

export function cancelRite() {
  state.rite = null;
  saveState();
  render();
}

export function extendPause() {
  if (!state.pause) return;
  state.pause.minutes = Math.min(45, state.pause.minutes + 5);
  state.pause.chimed = false;
  saveState();
  render();
}
