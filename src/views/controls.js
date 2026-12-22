import {
  beginBlock,
  cancelBlock,
  cancelRite,
  chainNext,
  discardReview,
  endBlock,
  endDay,
  extendPause,
  lightPause,
  keepPlanned,
  startBlock,
  takePause,
} from "../actions/blocks.js";
import { closeStale, staleEnds } from "../actions/open-block.js";
import { noteBlock } from "../actions/review.js";
import { showTab } from "../app/navigation.js";
import { refresh } from "../app/render.js";
import { MIN, SERIES_MAX } from "../constants.js";
import { canChain, overtime, pauseMinutes } from "../domain/rhythm.js";
import { $ } from "../lib/dom.js";
import { atTime, formatDuration } from "../lib/time.js";
import { liveNotes, sessionOf } from "../state/selectors.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { confirmTwice } from "../ui/confirm.js";
import { ICON } from "../ui/icons.js";
import { reviewHTML, wireReview } from "./review.js";

export function renderControls() {
  {
    const n = document.activeElement && document.activeElement.id === "b-note" ? document.activeElement : null;
    if (n) noteBlock(n.value);
  }
  const c = $("#controls"),
    r = state.review;
  const row = (main, sec = "") => `<div class="controls">${main}</div>${sec ? `<div class="controls">${sec}</div>` : ""}`;
  const stopBtn = `<button class="btn md" id="b-stop" type="button">${ICON.stop}Terminer la session</button>`;
  let html;
  if (ui.stale && state.active) {
    html = staleHTML();
  } else if (state.active && state.active.light) {
    html = row(`<button class="btn fill sage" id="b-lp" type="button">${ICON.pauseI}Faire une pause</button>`, stopBtn);
  } else if (state.rite) {
    html = row(
      `<button class="btn fill blue" id="b-go" type="button">${ICON.play}Commencer maintenant</button>`,
      `<button class="btn quiet md" id="b-x" type="button">Annuler</button>`,
    );
  } else if (state.active) {
    html = row(
      `<button class="btn fill blue" id="b-end" type="button">${ICON.stop}Terminer le bloc</button>`,
      `<button class="btn quiet md" id="b-cancel" type="button">Annuler le bloc</button>`,
    );
  } else if (r) {
    const chain = canChain(r),
      next = Math.max(1, Math.min(state.settings.cap, Math.floor(SERIES_MAX - r.total / MIN)));
    html = `<div class="review">${reviewHTML(r, "Comment était ta concentration ?")}
      ${(() => {
        const k = liveNotes().filter((x) => x.sid === r.sid).length;
        return k
          ? `<p class="hint review-notes">${k} note${k > 1 ? "s" : ""} rapide${k > 1 ? "s" : ""} prise${k > 1 ? "s" : ""} pendant ce bloc. <button type="button" class="link-btn" id="b-notes">Les voir dans Notes</button></p>`
          : "";
      })()}
      ${chain && r.rating === 4 ? `<p class="hint">Tu es en flow : enchaîne tant que ça coule.</p>` : chain ? `<p class="hint">Bloc court : tu peux enchaîner sans pause.</p>` : ""}
      ${row(`${chain ? `<button class="btn fill blue" id="b-chain" type="button">${ICON.play}Enchaîner ${next} min</button>` : ""}<button class="btn fill sage" id="b-pause" type="button">${ICON.pauseI}Prendre la pause · ${pauseMinutes(r.total)} min</button>`, stopBtn)}
      ${overtime(r) ? `<button type="button" class="link-btn" id="b-planned">Bloc oublié en route ? Ne compter que les ${formatDuration(r.cap * MIN)} prévues</button>` : ""}
      <button type="button" class="link-btn" id="b-discard">Bloc lancé par erreur ? Le supprimer</button></div>`;
  } else if (state.pause) {
    const over = Date.now() - state.pause.start >= state.pause.minutes * MIN;
    const btns = row(
      `<button class="btn fill blue" id="b-start" type="button">${ICON.play}${over ? "Nouveau bloc" : "Reprendre maintenant"}</button>`,
      `${over ? "" : `<button class="btn md" id="b-ext" type="button">${ICON.plus}5 min de pause</button>`}${stopBtn}`,
    );
    const pr = state.pause.rev && sessionOf(state.pause.rev) ? state.pause.rev : null;
    html = pr ? `<div class="review">${reviewHTML(pr, "Ton bloc léger : comment était ta concentration ?")}${btns}</div>` : btns;
  } else {
    html = row(
      `<button class="btn fill blue" id="b-start" type="button" ${state.currentTaskId ? "" : "disabled"}>${ICON.play}${state.mode === "light" ? "Démarrer le chrono" : "Démarrer le bloc"} <span class="kbd" aria-hidden="true">Espace</span></button>`,
    );
  }
  c.innerHTML = html;
  const on = (id, fn) => {
    const b = c.querySelector("#" + id);
    if (b) b.onclick = fn;
  };
  on("b-planned", keepPlanned);
  on("b-lp", lightPause);
  on("b-stop", endDay);
  on("st-at", () => closeStale("at"));
  on("st-cap", () => closeStale("cap"));
  on("st-now", () => closeStale("now"));
  on("st-drop", () => closeStale(null));
  on("b-go", startBlock);
  on("b-x", cancelRite);
  on("b-end", endBlock);
  on("b-notes", () => showTab("notes", true));
  on("b-chain", chainNext);
  on("b-pause", takePause);
  on("b-start", beginBlock);
  on("b-ext", extendPause);
  const bc = c.querySelector("#b-cancel");
  if (bc) bc.onclick = () => confirmTwice(bc, "Confirmer l'annulation", cancelBlock);
  const bd = c.querySelector("#b-discard");
  if (bd) bd.onclick = () => confirmTwice(bd, "Confirmer la suppression de ce bloc", discardReview);
  if (c.querySelector(".review")) wireReview(c);
  $("#rest-note").hidden = !state.pause;
  refresh("settings");
  refresh("quickNote");
}

export function staleHTML() {
  const a = state.active,
    e = staleEnds();
  return `<div class="stale" role="group" aria-labelledby="stale-h"><h3 id="stale-h">Ton bloc tournait encore</h3>
    <p>L'appli s'est fermée ou mise en veille ${atTime(ui.stale.at).includes(" à ") ? "le" : "vers"} ${atTime(ui.stale.at)}, pendant ${a.light ? "un bloc léger" : "un bloc"} commencé ${atTime(a.start).includes(" à ") ? "le" : "à"} ${atTime(a.start)}. Où l'arrêter ?</p>
    <div class="controls"><button class="btn fill blue md" id="st-at" type="button">Arrêté vers ${atTime(e.at)} · ${formatDuration(e.at - a.start)}</button>
      ${e.cap ? `<button class="btn md" id="st-cap" type="button">Durée prévue · ${formatDuration(e.cap - a.start)}</button>` : ""}
      <button class="btn md" id="st-now" type="button">Jusqu'à maintenant · ${formatDuration(e.now - a.start)}</button>
      <button class="btn quiet md" id="st-drop" type="button">Ne pas l'enregistrer</button></div></div>`;
}
