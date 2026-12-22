import { addNote } from "../actions/notes.js";
import { showTab } from "../app/navigation.js";
import { refresh } from "../app/render.js";
import { setZen } from "../app/zen.js";
import { $ } from "../lib/dom.js";
import { liveNotes } from "../state/selectors.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { announce } from "../ui/announce.js";

export function renderQuickNote() {
  {
    const i = $("#qnote-in"),
      ph = innerWidth < 480 ? "Une tâche, une info…" : "Noter sans décrocher : une tâche, une info…";
    if (i.placeholder !== ph) i.placeholder = ph;
  }
  const f = $("#qnote"),
    running = !!(state.active || state.rite) && !ui.stale,
    show = ui.zen || (running && ui.tab === "focus");
  if (f.hidden === show) f.hidden = !show;
  const sid = state.active ? state.active.id : null,
    n = sid ? liveNotes().filter((x) => x.sid === sid).length : 0,
    meta = $("#qnote-meta");
  const html = n
    ? `${n} note${n > 1 ? "s" : ""} pendant ce bloc · <button type="button" id="qnote-see">les voir</button>`
    : running
      ? "Entrée pour enregistrer : la note t'attendra dans l'onglet Notes."
      : "";
  if (meta.dataset.h !== html) {
    if (meta.dataset.h && n) {
      meta.classList.add("flash");
      setTimeout(() => meta.classList.remove("flash"), 900);
    }
    meta.dataset.h = html;
    meta.innerHTML = html;
    const b = $("#qnote-see");
    if (b)
      b.onclick = () => {
        setZen(false);
        showTab("notes", true);
      };
  }
}

export function initQuickNote() {
  $("#qnote").onsubmit = (e) => {
    e.preventDefault();
    const i = $("#qnote-in"),
      n = addNote(i.value);
    if (!n) {
      i.focus();
      return;
    }
    i.value = "";
    refresh("quickNote");
    refresh("notes");
    announce("Note enregistrée.");
    i.focus();
  };
  $("#qnote-in").onkeydown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      e.target.blur();
    }
  };
}
