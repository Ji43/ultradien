import { addCause, noteBlock, rateBlock, toggleCause } from "../actions/review.js";
import { refresh } from "../app/render.js";
import { RATINGS } from "../constants.js";
import { $, escapeHtml } from "../lib/dom.js";
import { causesList, currentReview, sessionOf } from "../state/selectors.js";
import { ui } from "../state/ui.js";
import { ICON } from "../ui/icons.js";

export function reviewHTML(r, q) {
  const s = sessionOf(r) || {},
    mine = new Set(s.causes || []);
  const open = ui.moreOpen === r.sid || (r.rating && r.rating <= 2) || !!s.note || mine.size;
  const list = [...causesList(), ...[...mine].filter((c) => !causesList().includes(c))];
  return `<div class="review-q" id="rq">${q}</div>
    <div class="rating" role="group" aria-labelledby="rq">${RATINGS.map((l, i) => `<button type="button" class="chip" data-rate="${i + 1}" aria-pressed="${r.rating === i + 1}">${l}</button>`).join("")}</div>
    ${
      open
        ? `<div class="review-more">
      <div class="cause-row" role="group" aria-labelledby="cause-l"><span class="field-label" id="cause-l">Ce qui t'a fait décrocher <span class="muted">(facultatif)</span></span>
        <div class="chips">${list.map((c) => `<button type="button" class="chip tag" data-cause="${escapeHtml(c)}" aria-pressed="${mine.has(c)}">${escapeHtml(c)}</button>`).join("")}
        ${
          ui.addCause === r.sid
            ? `<input class="input" id="cause-new" maxlength="30" placeholder="Nouvelle cause, puis Entrée" aria-label="Nouvelle cause" style="width:auto;flex:1 1 180px;min-height:var(--hit);padding:6px 12px">`
            : `<button type="button" class="chip tag" id="cause-add">${ICON.plus}Nouvelle cause</button>`
        }</div></div>
      <div class="note-row"><label class="field-label" for="b-note">Note perso <span class="muted">(facultatif)</span></label>
        <input class="input" id="b-note" maxlength="200" autocomplete="off" placeholder="Ce qui a aidé ou gêné ta concentration" value="${escapeHtml(s.note || "")}"></div></div>`
        : `<button type="button" class="link-btn" id="b-more">${ICON.plus}Noter une cause de décrochage ou un commentaire</button>`
    }`;
}

export function wireReview(c) {
  c.querySelectorAll("[data-rate]").forEach((b) => (b.onclick = () => rateBlock(+b.dataset.rate)));
  const r = currentReview(),
    op = c.querySelector("#b-more");
  if (op)
    op.onclick = () => {
      ui.moreOpen = r.sid;
      refresh("controls");
      const f = c.querySelector("[data-cause]");
      if (f) f.focus();
    };
  c.querySelectorAll("[data-cause]").forEach(
    (b) =>
      (b.onclick = () => {
        toggleCause(b.dataset.cause);
        refresh("controls");
      }),
  );
  const ad = c.querySelector("#cause-add");
  if (ad)
    ad.onclick = () => {
      ui.addCause = r.sid;
      refresh("controls");
      const i = $("#cause-new");
      if (i) i.focus();
    };
  const ni = c.querySelector("#cause-new");
  if (ni) {
    ni.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const n = addCause(ni.value);
        if (n) toggleCause(n, true);
        ui.addCause = null;
        refresh("controls");
        const b = $(`[data-cause="${CSS.escape(n || "")}"]`);
        if (b) b.focus();
      }
      if (e.key === "Escape") {
        ui.addCause = null;
        refresh("controls");
      }
    };
  }
  const n = c.querySelector("#b-note");
  if (n) {
    n.onchange = () => noteBlock(n.value);
    n.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        n.blur();
      }
    };
  }
}
