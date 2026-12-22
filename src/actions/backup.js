import { mergeById, mergeSessions } from "../lib/merge.js";
import { allSessions } from "../state/selectors.js";
import {
  fixInk,
  logs,
  mergeNotes,
  notebook,
  persist,
  purgeDeleted,
  saveNotes,
  saveState,
  state,
  stateBody,
  unionDeleted,
} from "../state/store.js";

/* Sauvegarde : export et import avec fusion */
export function backupJSON() {
  return JSON.stringify(
    { app: "ultradien", v: 1, exported: new Date().toISOString(), state: stateBody(), logs, notes: notebook },
    null,
    1,
  );
}

export function mergeBackup(o) {
  if (!o || o.app !== "ultradien" || !o.state) throw new Error("format");
  const before = allSessions().length;
  state.projects = mergeById(state.projects, o.state.projects);
  state.projects.forEach(fixInk);
  state.tasks = mergeById(state.tasks, o.state.tasks);
  if (!state.currentTaskId) state.currentTaskId = o.state.currentTaskId || null;
  unionDeleted(o.state.deleted);
  const changed = new Set(purgeDeleted());
  for (const [k, l] of Object.entries(o.logs || {})) {
    if (!/^log-\d{4}-\d{2}$/.test(k)) continue;
    const m = mergeSessions((logs[k] || {}).sessions, l.sessions);
    if (m.changed) {
      logs[k] = { sessions: m.list };
      changed.add(k);
    }
  }
  for (const k of purgeDeleted()) changed.add(k);
  if (o.notes && mergeNotes(o.notes)) saveNotes();
  saveState();
  for (const k of changed) persist(k);
  return Math.max(0, allSessions().length - before);
}
