import { touch, uid } from "../lib/ids.js";
import { noteById, projById, taskById } from "../state/selectors.js";
import { notebook, saveNotes, saveState, state } from "../state/store.js";

export function addNote(text) {
  text = String(text || "")
    .trim()
    .slice(0, 300);
  if (!text) return null;
  const a = state.active,
    n = touch({
      id: uid(),
      text,
      at: Date.now(),
      taskId: a ? a.taskId : state.rite || state.review ? state.currentTaskId : null,
      sid: a ? a.id : null,
      done: false,
    });
  notebook.items.push(n);
  saveNotes();
  return n;
}

export function setNoteDone(id, done) {
  const n = noteById(id);
  if (!n) return;
  n.done = done;
  touch(n);
  saveNotes();
}

export function deleteNote(id) {
  const i = notebook.items.findIndex((n) => n.id === id);
  if (i < 0) return;
  notebook.items[i] = touch({ id, del: true });
  saveNotes();
}

export function noteToTask(id) {
  const n = noteById(id);
  if (!n) return;
  const from = taskById(n.taskId),
    pid = from && projById(from.projectId) ? from.projectId : null;
  const t = touch({ id: uid(), name: n.text.split("\n")[0].slice(0, 80), projectId: pid, created: Date.now(), archived: false });
  state.tasks.push(t);
  n.done = true;
  n.taskMade = t.id;
  touch(n);
  saveState();
  saveNotes();
  return { t, p: projById(pid) };
}
