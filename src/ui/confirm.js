/* Confirmation en deux temps : le bouton change de texte (et de nom pour le lecteur d'écran), puis revient après 5 s */
export function confirmTwice(btn, label, fn, aria) {
  if (btn.dataset.arm) {
    fn();
    return;
  }
  btn.dataset.arm = 1;
  const old = btn.innerHTML,
    oldAria = btn.getAttribute("aria-label");
  btn.innerHTML = label;
  btn.classList.add("armed");
  btn.setAttribute("aria-label", aria || label.replace(/<[^>]+>/g, ""));
  setTimeout(() => {
    if (btn.isConnected && btn.dataset.arm) {
      delete btn.dataset.arm;
      btn.innerHTML = old;
      btn.classList.remove("armed");
      if (oldAria) btn.setAttribute("aria-label", oldAria);
      else btn.removeAttribute("aria-label");
    }
  }, 5000);
}
