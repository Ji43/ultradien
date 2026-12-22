import { refresh, render } from "../app/render.js";
import { canonical, mergeById, mergeSessions } from "../lib/merge.js";
import { read, readJSON, write } from "../lib/storage.js";
import {
  blank,
  documents,
  fixInk,
  logs,
  mergeNotes,
  onPersist,
  purgeDeleted,
  saveLocal,
  state,
  unionDeleted,
} from "../state/store.js";
import { ui } from "../state/ui.js";
import { CONFIGURED, account, fetchDocs, fetchHeads, forgetSession, signIn, upsertDocs } from "./supabase.js";

/* Synchronisation hors ligne d'abord, seulement quand c'est utile :
   - envoi : 30 s après la dernière modification (les rafales sont groupées), et tout de suite quand on quitte l'appli ;
   - réception : à l'ouverture, au retour sur l'appli après 5 min d'absence, au retour du réseau, ou sur demande ;
   - chaque synchro commence par une petite requête (identifiants et dates) : les contenus ne sont téléchargés
     que pour les documents modifiés ailleurs. Aucune interrogation périodique, à ne pas réintroduire. */
const PUSH_DELAY = 30000,
  STALE = 5 * 60000;
const DIRTY_KEY = "ultradien.dirty",
  LAST_KEY = "ultradien.lastSync",
  KNOWN_KEY = "ultradien.known";
const LOG_ID = /^log-\d{4}-\d{2}$/;

const dirty = new Set(readJSON(DIRTY_KEY, [])); // documents modifiés ici, pas encore envoyés
const during = new Set(); // modifiés pendant un envoi en cours : ils devront repartir
let known = readJSON(KNOWN_KEY, {}); // date de la dernière version vue de chaque document
let last = +read(LAST_KEY) || 0,
  running = false,
  again = false,
  error = "",
  timer = null;

const saveDirty = () => write(DIRTY_KEY, JSON.stringify([...dirty]));
const saveKnown = () => write(KNOWN_KEY, JSON.stringify(known));
const announce = () => {
  refresh("status");
  refresh("sync");
};

/* Ce que l'interface a besoin de savoir */
export const syncStatus = () => ({
  configured: CONFIGURED,
  account: account(),
  running,
  error,
  last,
  waiting: dirty.size,
  online: navigator.onLine,
});

function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(syncNow, ms);
}

function mergeRemoteState(r) {
  unionDeleted(r.deleted);
  state.projects = mergeById(state.projects, r.projects);
  state.projects.forEach(fixInk);
  state.tasks = mergeById(state.tasks, r.tasks);
  if ((r.updAt || 0) > (state.updAt || 0)) {
    state.settings = Object.assign(blank().settings, r.settings || state.settings);
    for (const k of ["active", "pause", "chain", "review", "rite", "dayEnd"]) state[k] = r[k] || null;
    state.mode = r.mode || state.mode;
    state.currentTaskId = r.currentTaskId || state.currentTaskId;
    state.updAt = r.updAt;
  }
  state.lastExport = Math.max(state.lastExport || 0, r.lastExport || 0) || null;
}

async function pull(before) {
  const heads = await fetchHeads(),
    remote = {};
  if (!Object.keys(known).length) {
    // premier passage sur cet appareil : tout ce qui manque en ligne part
    const there = new Set(heads.map((h) => h.id));
    Object.keys(before).forEach((k) => {
      if (!there.has(k)) dirty.add(k);
    });
  }
  const changed = heads.filter((h) => known[h.id] !== h.updated_at).map((h) => h.id);
  if (!changed.length) return remote;
  for (const row of await fetchDocs(changed)) {
    remote[row.id] = row.body;
    known[row.id] = row.updated_at;
  }
  if (remote.state) mergeRemoteState(remote.state);
  for (const [k, body] of Object.entries(remote)) {
    if (!LOG_ID.test(k)) continue;
    const merged = mergeSessions((logs[k] || {}).sessions, body && body.sessions);
    if (merged.changed) logs[k] = { sessions: merged.list };
  }
  if (remote.notes) mergeNotes(remote.notes);
  purgeDeleted();
  saveLocal();
  return remote;
}

/* Envoi : ce qui a été modifié ici, ou ce que la fusion a fait évoluer */
async function push(before, remote) {
  const updated_at = new Date().toISOString(),
    out = [];
  during.clear();
  for (const [id, body] of Object.entries(documents())) {
    const now = canonical(body);
    if (dirty.has(id) || (id in remote ? canonical(remote[id]) !== now : now !== before[id])) out.push({ id, body, updated_at });
  }
  if (out.length) for (const h of (await upsertDocs(out)) || []) known[h.id] = h.updated_at;
}

const snapshot = () => Object.fromEntries(Object.entries(documents()).map(([k, v]) => [k, canonical(v)]));

function redraw() {
  const typing = document.activeElement && document.activeElement.closest("#add-form,#newproj-form,#sync-form");
  if (!ui.editing && !typing) render();
  else {
    refresh("dial");
    refresh("controls");
  }
}

export async function syncNow() {
  clearTimeout(timer);
  if (!CONFIGURED || !account() || !navigator.onLine) {
    refresh("status");
    return;
  }
  if (running) {
    again = true;
    return;
  }
  running = true;
  refresh("status");
  try {
    const before = snapshot(),
      remote = await pull(before);
    await push(before, remote);
    saveKnown();
    dirty.clear();
    during.forEach((id) => dirty.add(id));
    saveDirty();
    last = Date.now();
    write(LAST_KEY, String(last));
    error = "";
    if (Object.keys(remote).length) {
      const after = snapshot();
      if (Object.keys(after).some((k) => after[k] !== before[k])) redraw();
    }
  } catch (e) {
    if (e.expired) {
      known = {};
      saveKnown();
      error = "Session expirée : reconnecte-toi.";
    } else if (!error)
      error =
        e.status === 404
          ? "Table introuvable : vérifie l'étape SQL du guide."
          : "Synchro impossible pour l'instant, nouvel essai bientôt.";
    if (account() && dirty.size) schedule(3 * 60000);
  } finally {
    running = false;
    announce();
    if (again) {
      again = false;
      if (dirty.size) schedule(2000);
    }
  }
}

export async function connect(email, password) {
  try {
    await signIn(email, password);
  } catch (e) {
    error = e.status === 400 ? "E-mail ou mot de passe incorrect." : "Connexion impossible : vérifie le réseau.";
    announce();
    return false;
  }
  error = "";
  announce();
  syncNow();
  return true;
}

export function disconnect() {
  forgetSession();
  known = {};
  saveKnown();
  error = "";
  announce();
}

export function initSync() {
  onPersist((id) => {
    dirty.add(id);
    during.add(id);
    saveDirty();
    refresh("status");
    schedule(PUSH_DELAY);
  });
  const stale = () => Date.now() - last > STALE;
  addEventListener("online", () => {
    refresh("status");
    if (account() && (dirty.size || stale())) syncNow();
  });
  addEventListener("offline", () => refresh("status"));
  document.addEventListener("visibilitychange", () => {
    if (!account()) return;
    if (document.hidden) {
      if (dirty.size) syncNow();
    } // on quitte l'appli : on envoie ce qui attend
    else if (stale()) schedule(300); // retour après une absence : on récupère
  });
  addEventListener("pagehide", () => {
    if (account() && dirty.size) syncNow();
  });
  if (account()) syncNow();
}
