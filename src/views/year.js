import { refresh } from "../app/render.js";
import { MIN } from "../constants.js";
import { $ } from "../lib/dom.js";
import { dayKey, formatDuration, keyDate, longDate } from "../lib/time.js";
import { modeOf, sumMs } from "../state/selectors.js";
import { ui } from "../state/ui.js";
import { dayInk, dayPageHTML, daysIndex } from "./day-page.js";

/* Carnet : grille annuelle (une case par jour, cachet à la couleur du projet dominant) et page du jour */
export const MONTHS_S = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

export function renderYear() {
  const box = $("#year-grid");
  if (!box) return;
  const idx = daysIndex(),
    now = new Date(),
    cy = now.getFullYear(),
    todayK = dayKey(Date.now());
  const years = [...idx.keys()].map((k) => +k.slice(0, 4)),
    minY = Math.min(cy, ...years);
  const Y = (ui.year = Math.max(minY, Math.min(cy, ui.year || cy)));
  if (!ui.day || +ui.day.slice(0, 4) !== Y || ui.day > todayK) {
    const inYear = [...idx.keys()].filter((k) => +k.slice(0, 4) === Y).sort();
    ui.day = Y === cy && (idx.has(todayK) || !inYear.length) ? todayK : inYear[inYear.length - 1] || `${Y}-01-01`;
  }
  $("#year-label").textContent = Y;
  $("#year-prev").disabled = Y <= minY;
  $("#year-next").disabled = Y >= cy;
  $("#year-prev").parentNode.hidden = minY === cy;
  let html =
    `<span class="yh yh-c" aria-hidden="true"></span>` +
    MONTHS_S.map((l, i) => `<span class="yh ym" style="--m:${i + 1}" aria-hidden="true">${l}</span>`).join("") +
    Array.from({ length: 31 }, (_, i) => `<span class="yh yd" style="--d:${i + 1}" aria-hidden="true">${i + 1}</span>`).join("");
  let active = 0;
  for (let m = 0; m < 12; m++) {
    const dim = new Date(Y, m + 1, 0).getDate();
    for (let d = 1; d <= dim; d++) {
      const k = `${Y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        list = idx.get(k),
        pos = `--m:${m + 1};--d:${d}`;
      if (k > todayK) {
        html += `<span class="yc fut" style="${pos}" aria-hidden="true"></span>`;
        continue;
      }
      const tot = list ? sumMs(list) : 0;
      if (list) active++;
      const lab = `${longDate(k)} : ${list ? `${list.length} bloc${list.length > 1 ? "s" : ""}, ${formatDuration(tot)}` : "aucun bloc"}`;
      const mark = list
        ? `<i style="--s:${(0.5 + 0.5 * Math.min(1, tot / (240 * MIN))).toFixed(2)};--c:var(--${dayInk(list)})${list.every((s) => modeOf(s) === "light") ? ";--b:dashed" : ""}"></i>`
        : "";
      html += `<button type="button" class="yc${list ? " on" : ""}${k === todayK ? " today" : ""}" style="${pos}" data-day="${k}" aria-label="${lab}" aria-pressed="${k === ui.day}" tabindex="${k === ui.day ? 0 : -1}">${mark}</button>`;
    }
  }
  box.innerHTML = html;
  $("#year-meta").textContent = active
    ? `${active} jour${active > 1 ? "s" : ""} avec au moins un bloc`
    : "Chaque bloc posera ici son tampon.";
  $("#daypage").innerHTML = dayPageHTML(ui.day, false);
}

export function selectDay(k, focus) {
  const box = $("#year-grid"),
    b = box.querySelector(`[data-day="${k}"]`);
  if (!b) return;
  ui.day = k;
  box.querySelectorAll("[data-day]").forEach((x) => {
    const on = x.dataset.day === k;
    x.setAttribute("aria-pressed", String(on));
    x.tabIndex = on ? 0 : -1;
  });
  $("#daypage").innerHTML = dayPageHTML(k, false);
  if (focus) b.focus();
}

export function initYear() {
  $("#year-grid").onclick = (e) => {
    const b = e.target.closest("[data-day]");
    if (b) selectDay(b.dataset.day, false);
  };
  $("#year-grid").onkeydown = (e) => {
    const b = e.target.closest("[data-day]");
    if (!b) return;
    const narrow = matchMedia("(max-width:620px)").matches;
    const day = narrow ? { ArrowDown: 1, ArrowUp: -1 } : { ArrowRight: 1, ArrowLeft: -1 },
      mon = narrow ? { ArrowRight: 1, ArrowLeft: -1 } : { ArrowDown: 1, ArrowUp: -1 };
    if (!(e.key in day) && !(e.key in mon)) return;
    e.preventDefault();
    const d = keyDate(b.dataset.day);
    if (e.key in day) d.setDate(d.getDate() + day[e.key]);
    else {
      const n = d.getDate();
      d.setDate(1);
      d.setMonth(d.getMonth() + mon[e.key]);
      d.setDate(Math.min(n, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    }
    selectDay(dayKey(d), true);
  };
  $("#year-prev").onclick = () => {
    ui.year--;
    ui.day = null;
    refresh("year");
  };
  $("#year-next").onclick = () => {
    ui.year++;
    ui.day = null;
    refresh("year");
  };
}
