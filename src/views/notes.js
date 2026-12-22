import { addNote, deleteNote, noteToTask, setNoteDone } from "../actions/notes.js";
import { refresh, render } from "../app/render.js";
import { $, escapeHtml } from "../lib/dom.js";
import { dateLabel } from "../lib/time.js";
import { liveNotes, taskById } from "../state/selectors.js";
import { ui } from "../state/ui.js";
import { announce } from "../ui/announce.js";
import { confirmTwice } from "../ui/confirm.js";
import { ICON } from "../ui/icons.js";
import { toast } from "../ui/toast.js";

/* Onglet Notes */
export function renderNotes() {
  const all = liveNotes(),
    open = all.filter((n) => !n.done),
    nf = ui.nf || "open";
  const c = $("#notes-count");
  c.hidden = !open.length;
  c.textContent = open.length;
  $("#tab-notes").setAttribute("aria-label", open.length ? `Notes, ${open.length} à traiter` : "Notes");
  if (ui.tab !== "notes") return;
  $("#notes-meta").textContent = all.length ? `${open.length} à traiter sur ${all.length}` : "";
  $("#notes-filter").innerHTML = [
    ["open", "À traiter", open.length],
    ["done", "Traitées", all.length - open.length],
    ["all", "Toutes", all.length],
  ]
    .map(
      ([v, l, n]) =>
        `<button type="button" class="chip" data-nf="${v}" aria-pressed="${nf === v}">${l} <span class="n num">${n}</span></button>`,
    )
    .join("");
  $("#notes-filter")
    .querySelectorAll("[data-nf]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          ui.nf = b.dataset.nf;
          refresh("notes");
        }),
    );
  const shown = nf === "all" ? all : nf === "done" ? all.filter((n) => n.done) : open;
  $("#notes-list").innerHTML = shown.length
    ? shown
        .map((n) => {
          const tk = taskById(n.taskId),
            made = n.taskMade && taskById(n.taskMade);
          return `<li class="nrow ${n.done ? "done" : ""}"><input type="checkbox" class="check" data-done="${n.id}" ${n.done ? "checked" : ""} aria-label="Traitée : ${escapeHtml(n.text.slice(0, 60))}">
        <div><p>${escapeHtml(n.text)}</p><div class="jmeta"><span class="num">${dateLabel(n.at)}</span>${tk ? `<span>pendant « ${escapeHtml(tk.name)} »</span>` : n.taskId ? `<span>pendant une tâche supprimée</span>` : ""}${made ? `<span>devenue la tâche « ${escapeHtml(made.name)} »</span>` : ""}</div></div>
        <div class="nact">${made || n.done ? "" : `<button type="button" class="ghost" data-totask="${n.id}">En faire une tâche</button>`}<button type="button" class="del-s" data-del-n="${n.id}" aria-label="Supprimer cette note" title="Supprimer cette note">${ICON.trash}</button></div></li>`;
        })
        .join("")
    : `<li class="nempty">${!all.length ? "Aucune note pour l'instant. Pendant un bloc, écris sous le minuteur<span class='kbd-only'> (ou touche N)</span> : la note arrive ici, sans quitter ta concentration." : nf === "open" ? "Tout est traité." : "Rien ici."}</li>`;
  const L = $("#notes-list");
  L.querySelectorAll("[data-done]").forEach(
    (b) =>
      (b.onchange = () => {
        setNoteDone(b.dataset.done, b.checked);
        refresh("notes");
        announce(b.checked ? "Note traitée." : "Note à traiter.");
      }),
  );
  L.querySelectorAll("[data-totask]").forEach(
    (b) =>
      (b.onclick = () => {
        const r = noteToTask(b.dataset.totask);
        if (!r) return;
        render();
        refresh("notes");
        toast(`Tâche « ${r.t.name} » créée${r.p ? ` dans ${r.p.name}` : ""}.`);
      }),
  );
  L.querySelectorAll("[data-del-n]").forEach(
    (b) =>
      (b.onclick = () =>
        confirmTwice(b, `${ICON.trash}Confirmer`, () => {
          deleteNote(b.dataset.delN);
          refresh("notes");
          toast("Note supprimée.");
        })),
  );
}

export function initNotes() {
  $("#notes-add").onsubmit = (e) => {
    e.preventDefault();
    const i = $("#notes-add-in"),
      n = addNote(i.value);
    if (!n) {
      i.focus();
      return;
    }
    i.value = "";
    ui.nf = ui.nf === "done" ? "open" : ui.nf;
    refresh("notes");
    i.focus();
  };
}
