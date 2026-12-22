import { MIN, RITE_MS, SERIES_MAX } from "../constants.js";
import { canChain, flowBreak } from "../domain/rhythm.js";
import { $ } from "../lib/dom.js";
import { formatClock, formatDuration } from "../lib/time.js";
import { dayTotals, taskById } from "../state/selectors.js";
import { state } from "../state/store.js";
import { fresh } from "../state/ui.js";

/* Dernières valeurs écrites dans la page, pour ne toucher que ce qui change */
const last = { phase: "", bg: "", running: null };

/* Cadran : anneau gris (barre de progression du kit), surligné au pastel de la phase */
export function renderDial() {
  const now = Date.now(),
    a = state.active,
    pz = state.pause,
    C = 190;
  let total,
    doneMin,
    warmMin = 0,
    phase,
    col = "none",
    big,
    sub,
    pins = [],
    cursor = false;
  const r = state.review,
    t0 = taskById(state.currentTaskId);
  if (a && a.light) {
    const el = now - a.start;
    total = 60;
    doneMin = Math.min(60, el / MIN);
    col = "lite";
    cursor = true;
    phase = "Travail léger";
    big = formatClock(el);
    sub =
      el >= 90 * MIN
        ? "Plus de 90 min : pense à faire une vraie pause."
        : `Chrono libre. Pause méritée si tu t'arrêtes maintenant : ${flowBreak(el)} min.`;
    pins = a.recenters.map((t) => Math.min(60, t / MIN));
    document.title = `${formatClock(el)} · Léger — Ultradien`;
  } else if (state.rite) {
    const el = Math.min(RITE_MS, now - state.rite.start),
      left = RITE_MS - el;
    total = RITE_MS / MIN;
    doneMin = el / MIN;
    col = "rite";
    cursor = true;
    phase = "Rituel d'entrée";
    big = formatClock(left + 999);
    sub = "Fixe un point devant toi, regard posé. Téléphone hors de portée.";
    document.title = `${formatClock(left + 999)} · Rituel — Ultradien`;
  } else if (a) {
    const base = (a.base || 0) / MIN,
      el = now - a.start;
    total = base + a.cap;
    doneMin = Math.min(total, base + el / MIN);
    warmMin = a.warm;
    cursor = true;
    const inWarm = el < a.warm * MIN;
    phase = inWarm ? "Échauffement" : "Concentration";
    col = inWarm ? "warm" : "focus";
    big = formatClock(el);
    sub = inWarm
      ? `Normal de flotter au début. Concentration dans ${Math.ceil((a.warm * MIN - el) / MIN)} min.`
      : base
        ? `Série : ${formatDuration(a.base + el)} sur ${SERIES_MAX} min. Tu peux t'arrêter avant.`
        : `Plafond dans ${Math.ceil((a.cap * MIN - el) / MIN)} min. Tu peux t'arrêter avant.`;
    pins = a.recenters.map((t) => base + t / MIN);
    document.title = `${formatClock(a.cap * MIN - el)} · ${phase} — Ultradien`;
  } else if (r) {
    total = SERIES_MAX;
    doneMin = Math.min(SERIES_MAX, r.total / MIN);
    col = "focus";
    cursor = true;
    phase = "Bloc terminé";
    big = formatClock(r.ms);
    sub = canChain(r)
      ? `Série : ${formatDuration(r.total)}. Enchaîne si ça coule, sinon pause.`
      : `Série : ${formatDuration(r.total)}. Place à la défocalisation.`;
    document.title = "Bloc terminé — Ultradien";
  } else if (pz) {
    total = pz.minutes;
    const el = now - pz.start;
    doneMin = Math.min(total, el / MIN);
    col = "rest";
    cursor = true;
    const over = el >= pz.minutes * MIN;
    phase = over ? "Pause terminée" : "Défocalisation";
    big = over ? "0:00" : formatClock(pz.minutes * MIN - el);
    sub = over
      ? "Prêt pour un nouveau bloc."
      : pz.light
        ? `Pause de ${pz.minutes} min, calculée sur ton temps de travail.`
        : `Pause de ${pz.minutes} min, loin de l'écran.`;
    document.title = over ? "Pause terminée — Ultradien" : `${big} · Pause — Ultradien`;
  } else {
    const d = dayTotals(),
      budget = state.settings.deepBudget || 120;
    total = state.settings.cap;
    doneMin = 0;
    warmMin = !t0 || total <= 15 ? 0 : state.settings.warm;
    phase = t0 ? "Prêt" : "Aucune tâche";
    big = `${state.settings.cap}:00`;
    if (state.mode === "light") {
      total = 60;
      warmMin = 0;
      big = "0:00";
      phase = t0 ? "Prêt, mode léger" : "Aucune tâche";
    }
    sub = !t0
      ? "Ajoute une tâche pour commencer."
      : state.mode === "light"
        ? "Chrono libre : la pause se calcule quand tu t'arrêtes."
        : d.deep >= budget * MIN
          ? `Budget profond atteint (${formatDuration(d.deep)}). Passe en mode léger ?`
          : total <= 15
            ? `Démarrage doux : ${total} min, sans échauffement. L'important est de commencer.`
            : `Bloc de ${total} min au plus. Profond aujourd'hui : ${formatDuration(d.deep)} sur ${formatDuration(budget * MIN)}.`;
    document.title = "Ultradien";
  }
  // On n'écrit dans la page que ce qui change : couleur de phase, mode « bloc en cours », annonce au lecteur d'écran
  const bg = col === "none" ? "#D8D8D8" : `var(--${col})`;
  if (bg !== last.bg) {
    document.documentElement.style.setProperty("--phase-bg", bg);
    last.bg = bg;
  }
  const running = !!(a || state.rite);
  if (running !== last.running) {
    document.body.classList.toggle("is-running", running);
    last.running = running;
  }
  if (phase !== last.phase) {
    if (last.phase) $("#live").textContent = phase;
    last.phase = phase;
  }
  // Cadran dessiné à la main : deux traits de feutre, surlignage pastel pour le temps écoulé
  const R0 = 120,
    R1 = 158,
    RM = (R0 + R1) / 2,
    BW = R1 - R0 - 8;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const xy = (r, m) => {
    const a = (m / total) * 2 * Math.PI;
    return [C + r * Math.sin(a), C - r * Math.cos(a)];
  };
  const f1 = (v) => v.toFixed(1);
  const sketch = (r, j) => {
    let d = "";
    const n = 40,
      o = rnd() * 0.4;
    for (let i = 0; i <= n + 1; i++) {
      const a = (i / n) * 2 * Math.PI + o,
        rr = r + (rnd() - 0.5) * j;
      d += `${i ? "L" : "M"}${f1(C + rr * Math.sin(a))} ${f1(C - rr * Math.cos(a))} `;
    }
    return d;
  };
  const arc = (r, m0, m1) => {
    if (m1 - m0 <= 0) return "";
    if (m1 - m0 >= total - 0.001) {
      const [x0, y0] = xy(r, 0),
        [xh, yh] = xy(r, total / 2);
      return `M${f1(x0)} ${f1(y0)} A${r} ${r} 0 1 1 ${f1(xh)} ${f1(yh)} A${r} ${r} 0 1 1 ${f1(x0)} ${f1(y0)}`;
    }
    const [x0, y0] = xy(r, m0),
      [x1, y1] = xy(r, m1);
    return `M${f1(x0)} ${f1(y0)} A${r} ${r} 0 ${m1 - m0 > total / 2 ? 1 : 0} 1 ${f1(x1)} ${f1(y1)}`;
  };
  const mark = (d, c, w, extra = "") =>
    d ? `<path d="${d}" fill="none" stroke="var(--${c})" stroke-width="${w}" stroke-linecap="round" ${extra}/>` : "";
  let svg = `<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><line x1="0" y1="0" x2="0" y2="7" stroke="var(--ink)" stroke-width="1.3" opacity=".45"/></pattern></defs>`;
  svg += `<circle cx="${C}" cy="${C}" r="${RM}" fill="none" stroke="var(--ground-2)" stroke-width="${R1 - R0}"/>`;
  // zone d'échauffement prévue : hachures
  if (warmMin > 0)
    svg +=
      mark(arc(RM, 0, warmMin), "warm", BW, 'style="opacity:var(--plan-op)"') +
      `<path d="${arc(RM, 0, warmMin)}" fill="none" stroke="url(#hatch)" stroke-width="${BW}"/>`;
  // surlignage du temps écoulé
  if (doneMin > 0) {
    const w = Math.min(doneMin, warmMin);
    if (w > 0) svg += mark(arc(RM, 0, w), "warm", BW);
    if (doneMin > w) svg += mark(arc(RM, w, doneMin), col === "none" ? "gray-2" : col, BW);
  }
  svg += `<path d="${sketch(R1, 1.2)}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>`;
  svg += `<path d="${sketch(R0, 1)}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/>`;
  // graduations toutes les 5 min (plus longues au quart d'heure)
  for (let m = 5; m < total; m += 5) {
    const bigT = m % 15 === 0,
      [xa, ya] = xy(R1 + 6, m),
      [xb, yb] = xy(R1 + (bigT ? 17 : 12), m);
    svg += `<line x1="${f1(xa + (rnd() - 0.5))}" y1="${f1(ya)}" x2="${f1(xb)}" y2="${f1(yb + (rnd() - 0.5))}" stroke="var(--ink)" stroke-width="${bigT ? 2.2 : 1.6}" stroke-linecap="round"/>`;
  }
  {
    const [x0, y0] = xy(R1 + 4, 0),
      [x1, y1] = xy(R1 + 22, 0);
    svg += `<line x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  // curseur : bouton du Toggle du kit (cerclé 2 px, ombre 0 2 4 à 8 %)
  if (cursor) {
    const [x, y] = xy(RM, Math.min(doneMin, total));
    svg += `<circle cx="${f1(x)}" cy="${f1(y + 2)}" r="13" fill="#000" opacity=".08"/><circle cx="${f1(x)}" cy="${f1(y)}" r="12" fill="var(--ground)" stroke="var(--ink)" stroke-width="2"/>`;
  }
  // recentrages : petits drapeaux roses à l'intérieur du cadran
  pins.forEach((m, i) => {
    const [x, y] = xy(R0 - 14, Math.min(total, m)),
      [x2, y2] = xy(R0 + 2, Math.min(total, m));
    svg += `<g class="${i + 1 === fresh.pin ? "pin-new" : ""}"><line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="var(--ink)" stroke-width="1.6"/><circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="var(--pin)" stroke="var(--ink)" stroke-width="2"/></g>`;
  });
  fresh.pin = 0;
  const digits = String(big).replace(/\d/g, (d) => `<span class="d">${d}</span>`);
  $("#pillow").innerHTML = `<svg viewBox="0 0 380 380" aria-hidden="true" focusable="false">${svg}</svg>
    <div class="center"><div class="clock num${/\s/.test(big) ? " small" : ""}">${digits}</div><div class="phase">${phase}</div></div>`;
  const ds = $("#dial-sub");
  if (ds.dataset.h !== sub) {
    ds.dataset.h = sub;
    ds.innerHTML = sub;
  }
}
