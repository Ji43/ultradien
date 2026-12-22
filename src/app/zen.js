import { showTab } from "./navigation.js";
import { refresh } from "./render.js";
import { $ } from "../lib/dom.js";
import { state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { announce } from "../ui/announce.js";

/* Mode zen : on ne garde que le minuteur et la note rapide. Échap ou le bouton pour sortir. */
export function setZen(on, quiet) {
  on = !!on;
  if (on && !state.active) return;
  if (on === !!ui.zen) return;
  const hadFocus = document.activeElement && document.activeElement.closest("#qnote");
  ui.zen = on;
  try {
    localStorage.setItem("ultradien.zen", on ? "1" : "");
  } catch (e) {}
  if (on && ui.tab !== "focus") showTab("focus");
  document.body.classList.toggle("zen", on);
  const b = $("#zen-btn");
  b.setAttribute("aria-pressed", String(on));
  b.querySelector("span").textContent = on ? "Quitter le zen" : "Zen";
  b.title = on ? "Revenir à l'interface complète (Échap)" : "Mode zen : ne garder que le minuteur (Z)";
  try {
    if (on && document.fullscreenEnabled && !document.fullscreenElement && matchMedia("(pointer:coarse)").matches)
      document.documentElement.requestFullscreen().catch(() => {});
    if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  } catch (e) {}
  refresh("quickNote");
  if (!quiet) announce(on ? "Mode zen : seul le minuteur reste affiché. Échap pour sortir." : "Interface complète.");
  else if (hadFocus)
    requestAnimationFrame(() => {
      const f = $(".rating .chip") || $("#controls button");
      if (f) f.focus();
    });
}

export function initZen() {
  $("#zen-btn").onclick = () => setZen(!ui.zen);
}
