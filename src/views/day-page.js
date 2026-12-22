import { showTab } from "../app/navigation.js";
import { refresh } from "../app/render.js";
import { MIN, RATINGS } from "../constants.js";
import { $, escapeHtml } from "../lib/dom.js";
import { dayKey, formatDuration, longDate } from "../lib/time.js";
import { allSessions, avgLevel, liveNotes, modeOf, projById, sumMs, taskById } from "../state/selectors.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { ICON } from "../ui/icons.js";

export const strHash = (s) => {
  let h = 0;
  for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return Math.abs(h);
};

export const sessInk = (s) => {
  const t = taskById(s.taskId),
    p = t && projById(t.projectId);
  return p ? p.ink : "none";
};

export function daysIndex() {
  const m = new Map();
  for (const s of allSessions()) {
    const k = dayKey(s.start);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(s);
  }
  return m;
}

export function dayInk(list) {
  const by = {};
  for (const s of list) {
    const k = sessInk(s);
    by[k] = (by[k] || 0) + s.ms;
  }
  return Object.entries(by).sort((a, b) => b[1] - a[1])[0][0];
}

export function stampHTML(s, i, press) {
  const t = taskById(s.taskId),
    size = Math.round(34 + 34 * Math.min(1, s.ms / (90 * MIN))),
    rot = (strHash(s.id) % 17) - 8,
    light = modeOf(s) === "light";
  const lab = `${t ? t.name : "Bloc"} : ${formatDuration(s.ms)}${light ? ", léger" : ""}`;
  return `<span class="stamp${press ? " press" : ""}" style="--sz:${size}px;--c:var(--${sessInk(s)});--rot:${rot}deg;--i:${i}" role="img" aria-label="${escapeHtml(lab)}" title="${escapeHtml(lab)}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" class="st-o"${light ? ' stroke-dasharray="5 3.5"' : ""}/><circle cx="20" cy="20" r="12.5" class="st-i"/></svg></span>`;
}

export function dayPageHTML(k, press) {
  const list = (daysIndex().get(k) || []).slice().sort((a, b) => a.start - b.start),
    tot = sumMs(list),
    isToday = k === dayKey(Date.now());
  const head = `<header class="dp-head"><h3>${longDate(k)}</h3><span class="meta num">${list.length ? `${list.length} bloc${list.length > 1 ? "s" : ""} · ${formatDuration(tot)}` : ""}</span></header>`;
  if (!list.length)
    return (
      head +
      `<p class="dp-empty">${isToday ? "Pas encore de bloc aujourd'hui : le premier tampon t'attend." : "Aucun bloc ce jour-là."}</p>`
    );
  const byT = new Map();
  for (const s of list) {
    const o = byT.get(s.taskId) || { ms: 0 };
    o.ms += s.ms;
    byT.set(s.taskId, o);
  }
  const rows = [...byT]
    .sort((a, b) => b[1].ms - a[1].ms)
    .map(([id, o]) => {
      const t = taskById(id),
        p = t && projById(t.projectId);
      return `<li><i class="pinhead" style="--c:var(--${p ? p.ink : "none"})"></i><span class="dp-t">${escapeHtml(t ? t.name : "Tâche supprimée")}${p ? ` <span class="dp-p">· ${escapeHtml(p.name)}</span>` : ""}</span><span class="num">${formatDuration(o.ms)}</span></li>`;
    })
    .join("");
  const deep = sumMs(list.filter((s) => modeOf(s) === "deep")),
    light = tot - deep,
    rec = list.reduce((a, s) => a + (s.recenters || 0), 0),
    lvl = avgLevel(list);
  const facts = [
    deep ? `Profond ${formatDuration(deep)}` : "",
    light ? `Léger ${formatDuration(light)}` : "",
    rec ? `${rec} recentrage${rec > 1 ? "s" : ""}` : "",
    lvl ? `niveau moyen : ${RATINGS[Math.round(lvl) - 1].toLowerCase()}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const notes = liveNotes().filter((n) => dayKey(n.at) === k);
  return (
    head +
    `<div class="stamps">${list.map((s, i) => stampHTML(s, i, press)).join("")}</div><ul class="dp-tasks">${rows}</ul>${facts ? `<p class="dp-facts">${facts}</p>` : ""}` +
    (notes.length
      ? `<div class="dp-notes"><h4>Notes du jour</h4><ul>${notes
          .slice(0, 6)
          .map((n) => `<li>${escapeHtml(n.text)}</li>`)
          .join(
            "",
          )}</ul>${notes.length > 6 ? `<p class="dp-more">Et ${notes.length - 6} de plus dans l'onglet Notes.</p>` : ""}</div>`
      : "")
  );
}

/* Page du jour à la clôture de la session, dans la vue Concentration */
export function renderTodayPage() {
  const el = $("#today-page");
  if (!el) return;
  const k = dayKey(Date.now()),
    de = state.dayEnd;
  const show = de && dayKey(de.at) === k && !state.active && !state.rite && ui.todayOff !== k;
  if (!show) {
    if (!el.hidden) {
      el.hidden = true;
      el.innerHTML = "";
      delete el.dataset.k;
    }
    return;
  }
  const press = ui.stampAnim === k;
  ui.stampAnim = null;
  const sig = `${k}|${allSessions().length}`;
  el.hidden = false;
  if (!press && el.dataset.k === sig) return;
  el.dataset.k = sig;
  el.innerHTML =
    `<button class="icon-btn dp-x" type="button" id="dp-x" aria-label="Fermer la page du jour">${ICON.x}</button><p class="dp-kicker">Page du jour</p>` +
    dayPageHTML(k, press) +
    `<div class="controls"><button class="btn md" type="button" id="dp-open">Ouvrir le carnet</button></div>`;
  $("#dp-x").onclick = () => {
    ui.todayOff = k;
    refresh("todayPage");
    $("#tab-focus").focus();
  };
  $("#dp-open").onclick = () => {
    ui.year = new Date().getFullYear();
    ui.day = k;
    showTab("hist", true);
  };
}
