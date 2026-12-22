import { deleteSession } from "../actions/blocks.js";
import { refresh, render } from "../app/render.js";
import { INKS, MIN, RATINGS } from "../constants.js";
import { $, escapeHtml } from "../lib/dom.js";
import { dateLabel, formatDuration, weekStart } from "../lib/time.js";
import {
  allSessions,
  avgLevel,
  dayTotals,
  inkOf,
  liveNotes,
  modeOf,
  projById,
  sumMs,
  taskById,
  totals,
} from "../state/selectors.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { confirmTwice } from "../ui/confirm.js";
import { ICON } from "../ui/icons.js";
import { toast } from "../ui/toast.js";

export const levelBadge = (f) =>
  f ? `<span class="lvl lvl-${f}">${RATINGS[f - 1]}</span>` : `<span class="lvl lvl-0">Non noté</span>`;

export function renderHistory() {
  const ss = allSessions(),
    now = new Date(),
    budget = state.settings.deepBudget || 120;
  // 1. Combien
  const dd = dayTotals(),
    week = ss.filter((s) => s.start >= weekStart(0)),
    wDeep = sumMs(week.filter((s) => modeOf(s) === "deep")),
    wLight = sumMs(week) - wDeep;
  const rated = week.filter((s) => s.focus),
    lvl = avgLevel(week),
    rec = week.length ? (week.reduce((a, s) => a + (s.recenters || 0), 0) / week.length).toFixed(1).replace(".", ",") : "0";
  const pct = Math.min(100, (dd.deep / (budget * MIN)) * 100);
  $("#summary").innerHTML = `
    <div class="stat main-stat"><h3>Aujourd'hui</h3><b class="num">${formatDuration(dd.deep)}</b>
      <div class="thread" role="img" aria-label="${Math.round(pct)} % du budget profond">${pct ? `<i style="width:${pct}%;--c:var(--focus)"></i>` : ""}</div>
      <p>en profond, sur un budget de ${formatDuration(budget * MIN)}${dd.light ? ` · ${formatDuration(dd.light)} en léger` : ""}</p></div>
    <div class="stat"><h3>Cette semaine</h3><b class="num">${formatDuration(wDeep)}</b><p>en profond${wLight ? ` · ${formatDuration(wLight)} en léger` : ""} · ${week.length} bloc${week.length > 1 ? "s" : ""}</p></div>
    <div class="stat"><h3>Concentration de la semaine</h3><b>${lvl ? RATINGS[Math.round(lvl) - 1] : "—"}</b><p>${rated.length ? `moyenne de ${rated.length} bloc${rated.length > 1 ? "s notés" : " noté"}` : "aucun bloc noté"} · ${rec} recentrage${rec === "1,0" || rec === "0" ? "" : "s"} par bloc</p></div>`;
  // Semaine
  const off = ui.weekOffset,
    start = weekStart(off),
    days = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  $("#week-title").textContent = off === 0 ? "Cette semaine" : off === -1 ? "Semaine dernière" : "Semaine";
  const dfmt = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
  $("#week-range").textContent = `du ${dfmt(start)} au ${dfmt(start + 6 * 864e5)}`;
  $("#week-next").disabled = off >= 0;
  const inWeek = ss.filter((s) => s.start >= start && s.start < start + 7 * 864e5);
  const byDay = days.map((_, i) => {
    const a = start + i * 864e5,
      b = a + 864e5,
      m = {};
    ss.filter((s) => s.start >= a && s.start < b).forEach((s) => {
      const p = (taskById(s.taskId) || {}).projectId,
        k = projById(p) ? p : "_";
      m[k] = (m[k] || 0) + s.ms;
    });
    return m;
  });
  const dayMax = Math.max(0, ...byDay.map((m) => Object.values(m).reduce((a, b) => a + b, 0)));
  const hMax = Math.max(2, Math.ceil(dayMax / 36e5), Math.ceil(budget / 60));
  const narrow = $("#chart").clientWidth < 560;
  const W = narrow ? 380 : 760,
    H = narrow ? 250 : 270,
    L = 42,
    B = 30,
    TOP = 22,
    cw = (W - L - 6) / 7,
    bw = Math.min(56, cw * 0.58);
  const y = (v) => H - B - (v / (hMax * 36e5)) * (H - B - TOP);
  const pat = [...INKS, "none"]
    .map(
      (k) =>
        `<pattern id="hatch-${k}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="var(--${k})"/><line x1="0" y1="0" x2="0" y2="8" stroke="#1B1B1B" stroke-width="1" opacity=".22"/></pattern>`,
    )
    .join("");
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Temps de travail par jour, du ${dfmt(start)} au ${dfmt(start + 6 * 864e5)}"><defs>${pat}</defs>`;
  const fs = 14;
  for (let h = 0; h <= hMax; h += hMax > 6 ? 2 : 1)
    svg += `<line x1="${L}" x2="${W - 4}" y1="${y(h * 36e5)}" y2="${y(h * 36e5)}" stroke="var(${h ? "--gray-2" : "--ink"})" stroke-width="${h ? 1 : 2}"/><text x="${L - 8}" y="${y(h * 36e5) + 4}" text-anchor="end" font-size="${fs}" fill="var(--ink-2)" font-family="Patrick Hand,cursive">${h} h</text>`;
  byDay.forEach((m, i) => {
    let acc = 0;
    const x = L + i * cw + (cw - bw) / 2;
    [...state.projects.map((p) => p.id), "_"]
      .filter((k) => m[k])
      .forEach((k) => {
        const ink = k === "_" ? "none" : inkOf(k),
          y0 = y(acc),
          y1 = y(acc + m[k]);
        acc += m[k];
        svg += `<rect x="${x}" y="${y1}" width="${bw}" height="${Math.max(0, y0 - y1)}" fill="url(#hatch-${ink})" stroke="var(--ink)" stroke-width="2" rx="4"/>`;
      });
    if (acc && !narrow)
      svg += `<text x="${x + bw / 2}" y="${y(acc) - 9}" text-anchor="middle" font-size="14" fill="var(--ink-2)" font-family="Patrick Hand,cursive">${formatDuration(acc)}</text>`;
    const isToday = off === 0 && i === (now.getDay() + 6) % 7;
    svg += `<text x="${x + bw / 2}" y="${H - 9}" text-anchor="middle" font-size="${fs}" text-decoration="${isToday ? "underline" : "none"}" fill="var(--${isToday ? "ink" : "ink-2"})" font-family="Patrick Hand,cursive">${days[i]}</text>`;
  });
  svg += `<line x1="${L}" x2="${W - 4}" y1="${y(budget * MIN)}" y2="${y(budget * MIN)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="7 6"/>`;
  if (!dayMax)
    svg += `<text x="${(W + L) / 2}" y="${H / 2}" text-anchor="middle" font-size="16" fill="var(--ink-2)" font-family="Patrick Hand,cursive">Aucun bloc enregistré cette semaine.</text>`;
  $("#chart").innerHTML = svg + "</svg>";
  const usedP = new Set(
    inWeek.map((s) => {
      const p = (taskById(s.taskId) || {}).projectId;
      return projById(p) ? p : "_";
    }),
  );
  $("#legend").innerHTML =
    [
      ...state.projects.filter((p) => usedP.has(p.id)).map((p) => ({ n: p.name, ink: p.ink })),
      ...(usedP.has("_") ? [{ n: "Sans projet", ink: "none" }] : []),
    ]
      .map((p) => `<span><i class="pinhead" style="--c:var(--${p.ink})"></i>${escapeHtml(p.n)}</span>`)
      .join("") + `<span><i class="budget-key"></i>Budget profond par jour (${formatDuration(budget * MIN)})</span>`;
  // 2. Sur quoi : projets dépliables en tâches
  const T = totals(),
    ws = weekStart(0),
    key = ui.sort === "week" ? "week" : "total";
  const gstat = (list) => {
    const o = { total: 0, week: 0, blocks: 0, recenters: 0, focus: 0, rated: 0 };
    list.forEach((s) => {
      o.total += s.ms;
      o.blocks++;
      o.recenters += s.recenters || 0;
      if (s.focus) {
        o.focus += s.focus;
        o.rated++;
      }
      if (s.start >= ws) o.week += s.ms;
    });
    return o;
  };
  const groupsH = [
    ...state.projects.map((p) => ({
      id: p.id,
      name: p.name,
      ink: p.ink,
      tasks: state.tasks.filter((t) => t.projectId === p.id),
    })),
    { id: "_", name: "Sans projet", ink: "none", tasks: state.tasks.filter((t) => !projById(t.projectId)) },
  ]
    .map((g) => ({ ...g, o: gstat(ss.filter((s) => g.tasks.some((t) => t.id === s.taskId))) }))
    .filter((g) => g.o.blocks)
    .sort((a, b) => b.o[key] - a.o[key]);
  $("#what-meta").textContent = ss.length ? `${formatDuration(sumMs(ss))} depuis le début` : "";
  const open = ui.openProj || (ui.openProj = new Set());
  const cells = (o) =>
    `<td class="r num">${formatDuration(o.total)}</td><td class="r num">${o.week ? formatDuration(o.week) : "—"}</td><td class="r num hide-md">${o.blocks}</td><td class="r num hide-md">${(o.recenters / o.blocks).toFixed(1).replace(".", ",")}</td><td class="hide-md">${o.rated ? RATINGS[Math.round(o.focus / o.rated) - 1] : "—"}</td>`;
  const th = (k, l) =>
    `<th class="r" aria-sort="${key === k ? "descending" : "none"}"><button type="button" data-sort="${k}">${l}</button></th>`;
  $("#totals").innerHTML =
    `<thead><tr><th>Projet et tâches</th>${th("total", "Total")}${th("week", "Semaine")}<th class="r hide-md">Blocs</th><th class="r hide-md">Recentrages par bloc</th><th class="hide-md">Concentration</th></tr></thead><tbody>` +
    (groupsH.length
      ? groupsH
          .map((g) => {
            const isOpen = open.has(g.id);
            const tasks = g.tasks.filter((t) => T[t.id]).sort((a, b) => (T[b.id][key] || 0) - (T[a.id][key] || 0));
            return (
              `<tr class="proj"><td><button type="button" class="expand" data-open="${g.id}" aria-expanded="${isOpen}"><i class="pinhead" style="--c:var(--${g.ink})"></i>${escapeHtml(g.name)}<span class="sr"> : ${tasks.length} tâche${tasks.length > 1 ? "s" : ""}</span></button></td>${cells(g.o)}</tr>` +
              (isOpen
                ? tasks
                    .map(
                      (t) =>
                        `<tr class="sub"><td>${escapeHtml(t.name)}${t.archived ? ' <span class="muted">(archivée)</span>' : ""}</td>${cells(gstat(ss.filter((s) => s.taskId === t.id)))}</tr>`,
                    )
                    .join("")
                : "")
            );
          })
          .join("")
      : `<tr><td colspan="6" class="muted" style="text-align:center;padding:18px">Le temps apparaîtra ici après ton premier bloc terminé.</td></tr>`) +
    "</tbody>";
  $("#totals")
    .querySelectorAll("[data-sort]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.sort = b.dataset.sort;
          refresh("carnet");
        }),
    );
  $("#totals")
    .querySelectorAll("[data-open]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          const id = b.dataset.open;
          if (open.has(id)) open.delete(id);
          else open.add(id);
          refresh("carnet");
        }),
    );
  // 3. Pourquoi : journal de tous les blocs, filtrable par niveau et par cause
  const since = Date.now() - 30 * 864e5,
    counts = {};
  ss.forEach((s) =>
    (s.causes || []).forEach((c) => {
      counts[c] = counts[c] || { all: 0, m: 0 };
      counts[c].all++;
      if (s.start >= since) counts[c].m++;
    }),
  );
  const causes = Object.entries(counts).sort((a, b) => b[1].all - a[1].all);
  const best = causes.length ? causes[0][1].all : 0,
    tops = causes.filter(([, v]) => v.all === best).map(([c]) => c);
  const andJoin = (a) => (a.length > 1 ? `${a.slice(0, -1).join(", ")} et ${a[a.length - 1]}` : a[0]);
  $("#why-meta").textContent = !best
    ? ""
    : tops.length > 1
      ? `Causes les plus fréquentes : ${andJoin(tops.slice(0, 3))} (${best} fois chacune)`
      : `Cause la plus fréquente : ${tops[0]} (${best} fois)`;
  const jl = ui.jl || 0,
    jc = ui.jc || "";
  const nLvl = (n) => ss.filter((s) => (s.focus || 0) === n).length;
  $("#jfilters").innerHTML =
    `<div class="chips" role="group" aria-label="Filtrer par niveau de concentration">${[[0, "Tous les blocs", ss.length], ...RATINGS.map((l, i) => [i + 1, l, nLvl(i + 1)])].map(([v, l, n]) => `<button type="button" class="chip" data-jl="${v}" aria-pressed="${jl === v}">${l} <span class="n num">${n}</span></button>`).join("")}</div>
    ${causes.length ? `<div class="chips" role="group" aria-label="Filtrer par cause de décrochage"><span class="label">Causes :</span>${causes.map(([c, v]) => `<button type="button" class="chip tag" data-jc="${escapeHtml(c)}" aria-pressed="${jc === c}">${escapeHtml(c)} <span class="n num">×${v.all}</span></button>`).join("")}</div>` : ""}`;
  $("#jfilters")
    .querySelectorAll("[data-jl]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.jl = +b.dataset.jl;
          ui.jn = 0;
          refresh("carnet");
        }),
    );
  $("#jfilters")
    .querySelectorAll("[data-jc]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.jc = ui.jc === b.dataset.jc ? "" : b.dataset.jc;
          ui.jn = 0;
          refresh("carnet");
        }),
    );
  const shown = ss.filter((s) => (!jl || s.focus === jl) && (!jc || (s.causes || []).includes(jc))).reverse(),
    jn = ui.jn || 15;
  $("#journal").innerHTML = shown.length
    ? shown
        .slice(0, jn)
        .map((s) => {
          const tk = taskById(s.taskId),
            noted = s.note || (s.causes && s.causes.length);
          return `<li class="jrow ${noted ? "noted" : ""}"><div class="jmeta"><span class="task-n">${escapeHtml(tk ? tk.name : "Tâche supprimée")}</span><span class="num">${dateLabel(s.start)}</span><span>${modeOf(s) === "light" ? "léger" : "profond"} · ${formatDuration(s.ms)}${s.recenters ? ` · ${s.recenters} recentrage${s.recenters > 1 ? "s" : ""}` : ""}${(() => {
            const k = liveNotes().filter((x) => x.sid === s.id).length;
            return k ? ` · ${k} note${k > 1 ? "s" : ""} rapide${k > 1 ? "s" : ""}` : "";
          })()}</span></div>
        <div class="jbody">${levelBadge(s.focus)}${(s.causes || []).map((c) => `<span class="ctag">${escapeHtml(c)}</span>`).join("")}${s.note ? `<p>${escapeHtml(s.note)}</p>` : ""}</div>
        <div class="jact"><button type="button" class="del-s" data-del-s="${s.id}" aria-label="Supprimer le bloc du ${dateLabel(s.start)}">${ICON.trash}</button></div></li>`;
        })
        .join("")
    : `<li class="empty">${ss.length ? "Aucun bloc pour ce filtre." : "Aucun bloc pour l'instant."}</li>`;
  $("#journal-more").hidden = shown.length <= jn;
  $("#journal")
    .querySelectorAll("[data-del-s]")
    .forEach(
      (b) =>
        (b.onclick = () =>
          confirmTwice(
            b,
            `${ICON.trash}Confirmer`,
            () => {
              deleteSession(b.dataset.delS);
              render();
              toast("Bloc supprimé des statistiques.");
            },
            "Confirmer la suppression de ce bloc",
          )),
    );
  $("#last-export").textContent = state.lastExport
    ? `Dernier export : ${new Date(state.lastExport).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`
    : "Aucun export pour l'instant";
}

export function initHistory() {
  $("#week-prev").onclick = () => {
    ui.weekOffset--;
    refresh("carnet");
  };
  $("#week-next").onclick = () => {
    if (ui.weekOffset < 0) {
      ui.weekOffset++;
      refresh("carnet");
    }
  };
  $("#journal-more").onclick = () => {
    ui.jn = (ui.jn || 15) + 30;
    refresh("carnet");
  };
}
