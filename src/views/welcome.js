import { beginBlock } from "../actions/blocks.js";
import { refresh } from "../app/render.js";
import { $, escapeHtml } from "../lib/dom.js";
import { dayKey, formatDuration, longDate } from "../lib/time.js";
import { allSessions, modeOf, projById, taskById } from "../state/selectors.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { ICON } from "../ui/icons.js";

/* Accueil : « Tu en étais là » à la 1re ouverture du jour (par appareil),
   et un mot de retour quand 3 jours pleins se sont écoulés sans bloc (tous appareils confondus). */
export const WKEY = "ultradien.welcome",
  AWAY_FULL_DAYS = 3;

export function welcomeSeen() {
  const k = dayKey(Date.now());
  if (ui.welcomeDay === k) return true;
  try {
    return localStorage.getItem(WKEY) === k;
  } catch (e) {
    return false;
  }
}

export function markWelcome() {
  const k = dayKey(Date.now());
  ui.welcomeDay = k;
  try {
    localStorage.setItem(WKEY, k);
  } catch (e) {}
}

export function welcomeInfo() {
  const ss = allSessions();
  if (!ss.length) return null;
  const byEnd = [...ss].sort((a, b) => (b.end || b.start) - (a.end || a.start));
  const lastEnd = byEnd[0].end || byEnd[0].start;
  const gap = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(lastEnd).setHours(0, 0, 0, 0)) / 864e5) - 1; // jours pleins sans bloc
  let t = null,
    last = null;
  for (const s of byEnd) {
    const x = taskById(s.taskId);
    if (x && !x.archived) {
      t = x;
      last = s;
      break;
    }
  }
  if (!t) t = taskById(state.currentTaskId);
  return t ? { t, last, back: gap >= AWAY_FULL_DAYS } : null;
}

export function renderWelcome() {
  const box = $("#welcome");
  if (!box) return;
  const busy = !!(state.active || state.rite || state.review || state.pause || false);
  if (busy && !welcomeSeen()) markWelcome(); // un bloc lancé autrement vaut « vu » pour aujourd'hui
  const info = !busy && !welcomeSeen() ? welcomeInfo() : null;
  if (!info) {
    if (!box.hidden) {
      box.hidden = true;
      box.innerHTML = "";
      delete box.dataset.k;
    }
    return;
  }
  const { t, last, back } = info,
    p = projById(t.projectId),
    key = `${t.id}|${back}|${last ? last.id : ""}|${t.name}`;
  box.hidden = false;
  if (box.dataset.k === key) return;
  box.dataset.k = key;
  box.innerHTML = `<button class="icon-btn w-x" type="button" id="w-x" aria-label="Fermer, je verrai plus tard">${ICON.x}</button>
    <h2 id="welcome-h">${back ? "Bon retour" : "Tu en étais là"}</h2>
    ${back ? `<p class="w-lead">Une coupure, ça arrive. On reprend tranquillement, un bloc à la fois. Tu travaillais sur :</p>` : ""}
    <p class="w-task"><i class="pinhead" style="--c:var(--${p ? p.ink : "none"})"></i><span>${escapeHtml(t.name)}</span>${p ? `<span class="w-proj">· ${escapeHtml(p.name)}</span>` : ""}</p>
    ${last ? `<p class="w-last">Dernier bloc : ${longDate(dayKey(last.start))}, ${formatDuration(last.ms)}${modeOf(last) === "light" ? " en léger" : ""}.</p>` : ""}
    <div class="controls"><button class="btn fill blue md" type="button" id="w-go">${ICON.play}Reprendre cette tâche</button><button class="btn quiet md" type="button" id="w-later">Autre chose</button></div>`;
  $("#w-go").onclick = () => {
    if (state.active) return;
    markWelcome();
    state.currentTaskId = t.id;
    state.mode = t.mode || "deep";
    state.dayEnd = null;
    beginBlock();
  };
  const later = () => {
    markWelcome();
    refresh("welcome");
    $("#task-pick").focus();
  };
  $("#w-later").onclick = later;
  $("#w-x").onclick = later;
}
