import { $ } from "../lib/dom.js";

/* Divers */
export let toastT;

export function toast(msg) {
  const t = $("#toast");
  t.classList.remove("on");
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add("on"));
  clearTimeout(toastT);
  toastT = setTimeout(() => {
    t.classList.remove("on");
  }, 3500);
}
