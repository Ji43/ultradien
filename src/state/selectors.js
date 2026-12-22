import { DEFAULT_CAUSES, OTHER } from "../constants.js";
import { weekStart } from "../lib/time.js";
import { logs, notebook, state } from "./store.js";

export const allSessions = () =>
  Object.values(logs)
    .flatMap((l) => l.sessions || [])
    .sort((a, b) => a.start - b.start);

/* Notes rapides : prises pendant un bloc (ou depuis l'onglet Notes), gardées dans leur propre document « notes ».
   Une note supprimée devient une marque { id, del } pour que la synchro et l'import ne la fassent pas revenir. */
export const liveNotes = () => notebook.items.filter((n) => !n.del).sort((a, b) => b.at - a.at);

export const noteById = (id) => notebook.items.find((n) => n.id === id && !n.del);

/* Dérivés */
export const projById = (id) => state.projects.find((p) => p.id === id);

export const taskById = (id) => state.tasks.find((t) => t.id === id);

export const inkOf = (pid) => {
  const p = projById(pid);
  return p ? p.ink : "none";
};

export function totals() {
  const out = {},
    ws = weekStart(0);
  for (const s of allSessions()) {
    const o = out[s.taskId] || (out[s.taskId] = { total: 0, week: 0, blocks: 0, recenters: 0 });
    o.total += s.ms;
    o.blocks++;
    o.recenters += s.recenters || 0;
    if (s.focus) {
      o.focus = (o.focus || 0) + s.focus;
      o.rated = (o.rated || 0) + 1;
    }
    if (s.start >= ws) o.week += s.ms;
  }
  return out;
}

export const seriesMs = () => (state.chain ? state.chain.ms : 0);

export const modeOf = (s) => s.mode || "deep";

export function dayTotals() {
  const d0 = new Date();
  d0.setHours(0, 0, 0, 0);
  const ss = allSessions().filter((s) => s.start >= d0.getTime());
  const deep = ss.filter((s) => modeOf(s) === "deep").reduce((a, s) => a + s.ms, 0),
    light = ss.filter((s) => modeOf(s) === "light").reduce((a, s) => a + s.ms, 0);
  return { deep, light, blocks: ss.length };
}

export const currentReview = () => state.review || (state.pause && state.pause.rev) || null;

export const sessionOf = (r) => {
  const log = logs[r.month];
  return log && (log.sessions || []).find((x) => x.id === r.sid);
};

export const ownCauses = () =>
  (Array.isArray(state.settings.causes) ? state.settings.causes : DEFAULT_CAUSES).filter((c) => c !== OTHER);

export const causesList = () => [...ownCauses(), OTHER];

export const sumMs = (list) => list.reduce((a, s) => a + s.ms, 0);

export const avgLevel = (list) => {
  const rated = list.filter((s) => s.focus);
  return rated.length ? rated.reduce((a, s) => a + s.focus, 0) / rated.length : 0;
};
