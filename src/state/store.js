import { INKS } from "../constants.js";
import { uniteDeleted, mergeNoteItems } from "../lib/merge.js";
import { monthKey } from "../lib/time.js";
import { toast } from "../ui/toast.js";
import { ui } from "./ui.js";

/* État de l'appli, en trois sortes de documents identiques en local et en base :
   - state    : projets, tâches, réglages, séance en cours, identifiants supprimés ;
   - logs     : un document « log-AAAA-MM » par mois, avec les blocs ;
   - notebook : les notes rapides.
   Les clés S, LOGS et NOTES du stockage local sont historiques : ne pas les renommer, des appareils en contiennent. */
const LOCAL_KEY = "ultradien.v1";

export const blank = () => ({
  projects: [],
  tasks: [],
  currentTaskId: null,
  settings: { cap: 90, warm: 7, ritual: true, ambient: "off", ambStop: "bloc", ambVol: 50, deepBudget: 120, causes: null },
  mode: "deep",
  active: null,
  pause: null,
  chain: null,
  review: null,
  rite: null,
  dayEnd: null,
  deleted: { t: [], p: [], s: [] },
});

export let state = blank();
export let logs = {};
export let notebook = { items: [] };

export const fixInk = (project, i) => {
  if (!INKS.includes(project.ink)) project.ink = INKS[i % INKS.length];
  return project;
};

function normalize() {
  state.settings = Object.assign(blank().settings, state.settings || {});
  state.deleted = Object.assign({ t: [], p: [], s: [] }, state.deleted || {});
  state.projects.forEach(fixInk);
}

/* ---------- Stockage local ---------- */
export function loadLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.S) {
      state = Object.assign(blank(), saved.S);
      normalize();
    }
    if (saved.LOGS) logs = saved.LOGS;
    if (saved.NOTES && Array.isArray(saved.NOTES.items)) notebook = saved.NOTES;
  } catch {
    /* stockage illisible ou interdit : on part d'un état vide */
  }
}

export function saveLocal() {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ S: state, LOGS: logs, NOTES: notebook }));
    ui.full = false;
  } catch {
    if (ui.full) return;
    ui.full = true;
    setTimeout(() => toast("Espace du navigateur plein : exporte une sauvegarde depuis le Carnet."), 0);
  }
}

/* ---------- Écriture : en local tout de suite, puis signalée aux abonnés (la synchro) ---------- */
const listeners = new Set();
export function onPersist(listener) {
  listeners.add(listener);
}

export function persist(docId) {
  saveLocal();
  listeners.forEach((listener) => listener(docId));
}

export const stateBody = () => ({
  updAt: state.updAt || 0,
  lastExport: state.lastExport || null,
  projects: state.projects,
  tasks: state.tasks,
  currentTaskId: state.currentTaskId,
  settings: state.settings,
  active: state.active,
  pause: state.pause,
  chain: state.chain || null,
  review: state.review || null,
  rite: state.rite || null,
  mode: state.mode || "deep",
  dayEnd: state.dayEnd || null,
  deleted: state.deleted,
  v: 1,
});

/* Tous les documents, tels qu'ils partent en synchronisation ou en sauvegarde */
export const documents = () => ({ state: stateBody(), notes: notebook, ...logs });

export function saveState() {
  state.updAt = Date.now();
  persist("state");
}
export const saveNotes = () => persist("notes");

export function addSession(session) {
  const key = monthKey(session.start);
  logs[key] = { sessions: [...((logs[key] || {}).sessions || []), session] };
  persist(key);
}

/* ---------- Suppressions : les identifiants supprimés sont gardés pour que la synchro et l'import ne les fassent pas revenir ---------- */
export function unionDeleted(theirs) {
  state.deleted = uniteDeleted(state.deleted, theirs);
}

/* Applique les suppressions ; renvoie les mois modifiés */
export function purgeDeleted() {
  const tasks = new Set(state.deleted.t),
    projects = new Set(state.deleted.p),
    sessions = new Set(state.deleted.s),
    changed = [];
  state.tasks = state.tasks.filter((t) => !tasks.has(t.id));
  state.projects = state.projects.filter((p) => !projects.has(p.id));
  state.tasks.forEach((t) => {
    if (t.projectId && projects.has(t.projectId)) t.projectId = null;
  });
  for (const [key, log] of Object.entries(logs)) {
    const all = log.sessions || [],
      keep = all.filter((s) => !sessions.has(s.id) && !tasks.has(s.taskId));
    if (keep.length !== all.length) {
      logs[key] = { sessions: keep };
      changed.push(key);
    }
  }
  if (state.currentTaskId && tasks.has(state.currentTaskId))
    state.currentTaskId = (state.tasks.find((t) => !t.archived) || {}).id || null;
  return changed;
}

export function mergeNotes(theirs) {
  const merged = mergeNoteItems(notebook.items, theirs && theirs.items);
  if (merged.changed) notebook = { items: merged.list };
  return merged.changed;
}
