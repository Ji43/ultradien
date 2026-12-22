import { addProject, addTask, deleteProject, deleteTask } from "../actions/tasks.js";
import { refresh, render } from "../app/render.js";
import { $, escapeHtml, smooth } from "../lib/dom.js";
import { touch } from "../lib/ids.js";
import { formatDuration } from "../lib/time.js";
import { allSessions, projById, taskById, totals } from "../state/selectors.js";
import { saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { confirmTwice } from "../ui/confirm.js";
import { ICON } from "../ui/icons.js";
import { toast } from "../ui/toast.js";

/* Tâches */
export function projOptions(sel) {
  return (
    `<option value="">Sans projet</option>` +
    state.projects
      .map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${escapeHtml(p.name)}</option>`)
      .join("") +
    `<option value="__new">Nouveau projet…</option>`
  );
}

export function renderPicker() {
  const live = state.tasks.filter((t) => !t.archived),
    pick = $("#task-pick");
  if (!live.length) {
    pick.innerHTML = `<option>Aucune tâche</option>`;
    pick.disabled = true;
    return;
  }
  pick.disabled = !!state.active;
  const cur = state.active ? state.active.taskId : state.currentTaskId;
  const groups = [
    ...state.projects.map((p) => ({ n: p.name, ts: live.filter((t) => t.projectId === p.id) })),
    { n: "Sans projet", ts: live.filter((t) => !projById(t.projectId)) },
  ].filter((g) => g.ts.length);
  pick.innerHTML =
    (cur && taskById(cur) ? "" : `<option value="">Choisir une tâche</option>`) +
    groups
      .map(
        (g) =>
          `<optgroup label="${escapeHtml(g.n)}">${g.ts.map((t) => `<option value="${t.id}" ${t.id === cur ? "selected" : ""}>${escapeHtml(t.name)}</option>`).join("")}</optgroup>`,
      )
      .join("");
}

export function renderTasks() {
  const T = totals(),
    live = state.tasks.filter((t) => ui.showArchived || !t.archived);
  const max = Math.max(1, ...state.tasks.map((t) => (T[t.id] || {}).total || 0));
  const groups = [
    ...state.projects.map((p) => ({ p, ts: live.filter((t) => t.projectId === p.id) })),
    { p: null, ts: live.filter((t) => !projById(t.projectId)) },
  ].filter((g) => g.ts.length || g.p);
  const all = allSessions().reduce((s, x) => s + x.ms, 0);
  $("#tasks-meta").textContent = all ? `${formatDuration(all)} au total` : "";
  const arch = state.tasks.filter((t) => t.archived).length,
    at = $("#archived-toggle");
  at.hidden = !arch;
  at.textContent = ui.showArchived ? "Masquer les tâches archivées" : `Afficher les tâches archivées (${arch})`;
  const G = $("#groups");
  if (!state.tasks.length && !state.projects.length) {
    const sugg = ["IODAS", "SolarWinds", "Arabe", "Code"].filter((n) => !state.projects.some((p) => p.name === n));
    G.innerHTML = `<div class="empty"><p>Aucune tâche pour l'instant. Écris-en une ci-dessus, ou crée un projet d'un clic :</p>
      <div class="chips">${sugg.map((n) => `<button class="chip" type="button" data-sugg="${n}">${ICON.plus}${n}</button>`).join("")}</div></div>`;
    G.querySelectorAll("[data-sugg]").forEach(
      (b) =>
        (b.onclick = () => {
          const id = addProject(b.dataset.sugg);
          saveState();
          refresh("projectSelect", id);
          refresh("tasks");
          $("#add-name").focus();
          toast(`Projet « ${b.dataset.sugg} » créé.`);
        }),
    );
    return;
  }
  const cur = state.active ? state.active.taskId : state.currentTaskId;
  G.innerHTML = groups
    .map((g) => {
      const ink = g.p ? g.p.ink : "none",
        gt = g.ts.reduce((s, t) => s + ((T[t.id] || {}).total || 0), 0);
      const editP = g.p && ui.editing === "p:" + g.p.id;
      return `<div class="group"><div class="group-head"><i class="pinhead" style="--c:var(--${ink})"></i>
      ${editP ? `<input class="input" data-rename-p="${g.p.id}" value="${escapeHtml(g.p.name)}" maxlength="40" aria-label="Renommer le projet">` : `<h3 class="group-name">${escapeHtml(g.p ? g.p.name : "Sans projet")}</h3>`}
      <span class="group-total num">${gt ? formatDuration(gt) : ""}</span>
      ${g.p && !editP ? `<button class="icon-btn" type="button" data-pmenu="${g.p.id}" aria-label="Options du projet ${escapeHtml(g.p.name)}" aria-expanded="${ui.pmenu === g.p.id}">${ICON.more}</button>` : `<span class="slot"></span>`}</div>
      ${g.p && ui.pmenu === g.p.id ? `<div class="menu"><p class="hint">En cas de suppression, ses tâches et leur temps sont gardés dans Sans projet.</p><button class="ghost" type="button" data-edit-p="${g.p.id}">Renommer</button><button class="ghost del-btn push" type="button" data-del-p="${g.p.id}">Supprimer le projet</button></div>` : ""}
      ${g.ts.length ? "" : `<p class="task-week" style="margin:0 0 6px 14px">Aucune tâche dans ce projet pour l'instant.</p>`}
      ${g.ts
        .map((t) => {
          const o = T[t.id] || { total: 0, week: 0 },
            w = o.total ? Math.max(3, (o.total / max) * 96) : 0,
            isCur = t.id === cur,
            editT = ui.editing === "t:" + t.id;
          return `<div class="task ${isCur ? "current" : ""} ${ui.menu === t.id ? "open" : ""}" data-task="${t.id}">
          ${
            editT
              ? `<input class="input" data-rename-t="${t.id}" value="${escapeHtml(t.name)}" maxlength="80" aria-label="Renommer la tâche">`
              : `<button type="button" class="task-sel" data-sel="${t.id}" aria-pressed="${isCur}"><span class="task-name">${escapeHtml(t.name)}${t.mode === "light" ? ' <span class="badge">léger</span>' : ""}${t.archived ? ' <span class="task-week">(archivée)</span>' : ""}</span>
            <span class="task-time num">${o.total ? formatDuration(o.total) : "—"}${o.week ? `<br><span class="task-week">${formatDuration(o.week)} cette sem.</span>` : ""}</span></button>`
          }
          <button class="icon-btn" type="button" data-menu="${t.id}" aria-label="Options de ${escapeHtml(t.name)}" aria-expanded="${ui.menu === t.id}">${ICON.more}</button>
          <div class="thread" aria-hidden="true">${w ? `<i style="width:${w}%;--c:var(--${ink})"></i>` : ""}</div></div>
          ${
            ui.menu === t.id
              ? `<div class="menu"><label for="mv-${t.id}">Projet</label><select class="select" id="mv-${t.id}" data-move="${t.id}">${projOptions(t.projectId)}</select>
            <label for="md-${t.id}">Mode</label><select class="select" id="md-${t.id}" data-mode="${t.id}"><option value="deep" ${(t.mode || "deep") === "deep" ? "selected" : ""}>Profond</option><option value="light" ${t.mode === "light" ? "selected" : ""}>Léger</option></select>
            <p class="hint">Profond ou léger ? Test de Cal Newport : combien de mois faudrait-il pour former un jeune diplômé à cette tâche ? Quelques semaines suffisent : elle est légère.</p>
            <button class="ghost" type="button" data-edit-t="${t.id}">Renommer</button><button class="ghost" type="button" data-arch="${t.id}">${t.archived ? "Désarchiver" : "Archiver"}</button><button class="ghost del-btn push" type="button" data-del-t="${t.id}">Supprimer</button></div>`
              : ""
          }`;
        })
        .join("")}</div>`;
    })
    .join("");
  G.querySelectorAll("[data-sel]").forEach(
    (b) =>
      (b.onclick = () => {
        if (state.active) {
          toast("Termine le bloc en cours pour changer de tâche.");
          return;
        }
        state.currentTaskId = b.dataset.sel;
        state.mode = (taskById(state.currentTaskId) || {}).mode || "deep";
        saveState();
        render();
      }),
  );
  G.querySelectorAll("[data-menu]").forEach(
    (b) =>
      (b.onclick = () => {
        const open = ui.menu !== b.dataset.menu;
        ui.menu = open ? b.dataset.menu : null;
        refresh("tasks");
        if (open) {
          const m = G.querySelector(".task.open + .menu");
          if (m) m.scrollIntoView({ block: "nearest", behavior: smooth() });
        }
      }),
  );
  G.querySelectorAll("[data-pmenu]").forEach(
    (b) =>
      (b.onclick = () => {
        ui.pmenu = ui.pmenu === b.dataset.pmenu ? null : b.dataset.pmenu;
        refresh("tasks");
      }),
  );
  G.querySelectorAll("[data-del-p]").forEach(
    (b) => (b.onclick = () => confirmTwice(b, "Confirmer la suppression", () => deleteProject(b.dataset.delP))),
  );
  G.querySelectorAll("[data-del-t]").forEach(
    (b) =>
      (b.onclick = () => {
        const id = b.dataset.delT,
          n = allSessions().filter((x) => x.taskId === id).length;
        confirmTwice(b, n ? `Confirmer : supprimer aussi ses ${n} bloc${n > 1 ? "s" : ""}` : "Confirmer la suppression", () =>
          deleteTask(id),
        );
      }),
  );
  G.querySelectorAll("[data-move]").forEach(
    (s) =>
      (s.onchange = () => {
        const t = taskById(s.dataset.move);
        if (s.value === "__new") {
          ui.pendingMove = t.id;
          showNewProj();
          return;
        }
        t.projectId = s.value || null;
        touch(t);
        ui.menu = null;
        saveState();
        render();
      }),
  );
  G.querySelectorAll("[data-mode]").forEach(
    (s) =>
      (s.onchange = () => {
        const t = taskById(s.dataset.mode);
        t.mode = s.value;
        touch(t);
        if (t.id === state.currentTaskId && !state.active) state.mode = t.mode;
        saveState();
        render();
      }),
  );
  G.querySelectorAll("[data-arch]").forEach(
    (b) =>
      (b.onclick = () => {
        const t = taskById(b.dataset.arch);
        if (state.active && state.active.taskId === t.id) {
          toast("Cette tâche est en cours.");
          return;
        }
        t.archived = !t.archived;
        touch(t);
        if (t.archived && state.currentTaskId === t.id)
          state.currentTaskId = (state.tasks.find((x) => !x.archived) || {}).id || null;
        ui.menu = null;
        saveState();
        render();
        toast(t.archived ? "Tâche archivée, son temps reste dans le carnet." : "Tâche désarchivée.");
      }),
  );
  const bindRename = (sel, get) =>
    G.querySelectorAll(sel).forEach((inp) => {
      inp.focus();
      inp.select();
      let closed = false;
      const done = (ok) => {
        if (closed) return;
        closed = true;
        const o = get(inp);
        if (ok && inp.value.trim() && o) {
          o.name = inp.value.trim();
          touch(o);
        }
        ui.editing = null;
        ui.menu = null;
        saveState();
        render();
      };
      inp.onkeydown = (e) => {
        if (e.key === "Enter") done(true);
        if (e.key === "Escape") done(false);
      };
      inp.onblur = () => done(true);
    });
  G.querySelectorAll("[data-edit-p]").forEach(
    (b) =>
      (b.onclick = () => {
        ui.editing = "p:" + b.dataset.editP;
        refresh("tasks");
      }),
  );
  G.querySelectorAll("[data-edit-t]").forEach(
    (b) =>
      (b.onclick = () => {
        ui.editing = "t:" + b.dataset.editT;
        refresh("tasks");
      }),
  );
  bindRename("[data-rename-p]", (i) => projById(i.dataset.renameP));
  bindRename("[data-rename-t]", (i) => taskById(i.dataset.renameT));
  if (!G.dataset.fade) {
    G.dataset.fade = "1";
    G.addEventListener("scroll", fadeGroups, { passive: true });
    addEventListener("resize", fadeGroups);
  }
  fadeGroups();
}

/* Fondu haut/bas quand la liste de tâches dépasse sa hauteur, pour signaler qu'on peut faire défiler */
export function fadeGroups() {
  const G = $("#groups");
  if (!G) return;
  const over = G.scrollHeight - G.clientHeight;
  G.classList.toggle("scroll-top", over > 1 && G.scrollTop <= 1);
  G.classList.toggle("scroll-bot", over > 1 && G.scrollTop >= over - 1);
  G.classList.toggle("scroll-mid", over > 1 && G.scrollTop > 1 && G.scrollTop < over - 1);
}

export function renderProjectSelect(sel) {
  const s = $("#add-proj");
  const v = sel !== undefined ? sel : s.value;
  s.innerHTML = projOptions(v);
}

export function showNewProj() {
  $("#newproj-form").hidden = false;
  $("#newproj-name").value = "";
  $("#newproj-name").focus();
}

export function initTasks() {
  $("#task-pick").onchange = (e) => {
    if (e.target.value) {
      state.currentTaskId = e.target.value;
      state.mode = (taskById(state.currentTaskId) || {}).mode || "deep";
      saveState();
      render();
    }
  };
  $("#add-proj").onchange = (e) => {
    if (e.target.value === "__new") {
      ui.pendingMove = null;
      showNewProj();
    }
  };
  $("#add-form").onsubmit = (e) => {
    e.preventDefault();
    const n = $("#add-name").value;
    if (!n.trim()) {
      $("#add-name").focus();
      return;
    }
    const p = $("#add-proj").value;
    addTask(n, p === "__new" ? null : p);
    $("#add-name").value = "";
    $("#add-name").focus();
  };
  $("#newproj-form").onsubmit = (e) => {
    e.preventDefault();
    const n = $("#newproj-name").value.trim();
    if (!n) return;
    const id = addProject(n);
    $("#newproj-form").hidden = true;
    if (ui.pendingMove) {
      const t = taskById(ui.pendingMove);
      if (t) {
        t.projectId = id;
        touch(t);
      }
      ui.pendingMove = null;
      ui.menu = null;
    }
    saveState();
    render();
    refresh("projectSelect", id);
    toast(`Projet « ${n} » créé.`);
    $("#add-name").focus();
  };
  $("#newproj-cancel").onclick = () => {
    $("#newproj-form").hidden = true;
    ui.pendingMove = null;
    refresh("projectSelect", "");
    refresh("tasks");
  };
  $("#archived-toggle").onclick = () => {
    ui.showArchived = !ui.showArchived;
    refresh("tasks");
  };
}
