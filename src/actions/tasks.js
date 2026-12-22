import { render } from "../app/render.js";
import { INKS } from "../constants.js";
import { touch, uid } from "../lib/ids.js";
import { projById, sessionOf, taskById } from "../state/selectors.js";
import { persist, purgeDeleted, saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { toast } from "../ui/toast.js";

export function deleteTask(id) {
  const rs = state.review && sessionOf(state.review);
  if ((state.active && state.active.taskId === id) || (rs && rs.taskId === id)) {
    toast("Termine d'abord le bloc en cours sur cette tâche.");
    return;
  }
  const name = (taskById(id) || {}).name;
  state.deleted.t.push(id);
  const changed = purgeDeleted();
  ui.menu = null;
  saveState();
  for (const k of changed) persist(k);
  render();
  toast(`Tâche « ${name} » supprimée, avec son temps.`);
}

export function deleteProject(id) {
  const name = (projById(id) || {}).name;
  state.tasks.forEach((t) => {
    if (t.projectId === id) {
      t.projectId = null;
      touch(t);
    }
  });
  state.deleted.p.push(id);
  purgeDeleted();
  ui.pmenu = null;
  saveState();
  render();
  toast(`Projet « ${name} » supprimé. Ses tâches sont dans Sans projet.`);
}

export function addProject(name) {
  name = name.trim();
  if (!name) return null;
  const ex = state.projects.find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (ex) return ex.id;
  const p = touch({ id: uid(), name, ink: INKS[state.projects.length % INKS.length] });
  state.projects.push(p);
  return p.id;
}

export function addTask(name, projectId) {
  name = name.trim();
  if (!name) return;
  const t = touch({ id: uid(), name, projectId: projectId || null, created: Date.now(), archived: false });
  state.tasks.push(t);
  if (!state.active) state.currentTaskId = t.id;
  saveState();
  render();
  toast(`Tâche « ${name} » ajoutée.`);
}
