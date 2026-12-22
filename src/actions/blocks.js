import { refresh, render } from "../app/render.js";
import { setZen } from "../app/zen.js";
import { MIN, SERIES_MAX } from "../constants.js";
import { canChain, flowBreak, overtime, pauseMinutes } from "../domain/rhythm.js";
import { toSession } from "../domain/session.js";
import { $ } from "../lib/dom.js";
import { uid } from "../lib/ids.js";
import { dayKey, formatDuration, monthKey } from "../lib/time.js";
import { ambient, unlockAudio } from "../services/audio.js";
import { askOnce, clearNotifications } from "../services/notify.js";
import { DEVICE } from "../state/device.js";
import { seriesMs, sessionOf } from "../state/selectors.js";
import { addSession, persist, purgeDeleted, saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";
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
  clearNotifications();
  if (ms < MIN) {
    toast("Moins d'une minute : non enregistré.");
    saveState();
    render();
    return;
  }
  addSession(toSession(a, end));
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
  const a = state.active,
    end = Date.now();
  if (a && end - a.start >= MIN) {
    addSession(toSession(a, end));
    ui.party = true;
  }
  state.active = null;
  state.rite = null;
  state.review = null;
  state.pause = null;
  state.chain = null;
  ambient.stop();
  clearNotifications();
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
  clearNotifications();
  askOnce().then((on) => {
    if (on) toast("Notifications activées : tu seras prévenu à la fin d'un cycle ou d'une pause.");
    refresh("settings");
  });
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
    warmChimed: false,
    dev: DEVICE,
  };
  ambient.blockStart();
  saveState();
  render();
}

/* Seule la personne arrête un bloc profond : passé la durée choisie, le minuteur alerte et continue de compter */
export function endBlock() {
  const a = state.active;
  if (!a) return;
  const end = Date.now(),
    ms = end - a.start;
  state.active = null;
  ambient.stop();
  clearNotifications();
  if (ms < MIN) {
    toast("Bloc de moins d'une minute : non enregistré.");
    saveState();
    render();
    return;
  }
  addSession(toSession(a, end));
  const total = (a.base || 0) + ms;
  state.chain = { ms: total };
  state.review = { sid: a.id, month: monthKey(a.start), ms, total, end, cap: a.cap, rating: null };
  setZen(false, true);
  saveState();
  render();
  confetti();
}

/* Bloc oublié en route : ne garder que la durée prévue */
export function keepPlanned() {
  const r = state.review,
    s = r && sessionOf(r);
  if (!s || !overtime(r)) return;
  const extra = r.ms - r.cap * MIN;
  s.ms -= extra;
  s.end -= extra;
  s.upd = Date.now();
  r.ms -= extra;
  r.total -= extra;
  if (state.chain) state.chain.ms -= extra;
  persist(r.month);
  saveState();
  render();
  toast(`Bloc ramené à ${formatDuration(r.ms)}.`);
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
