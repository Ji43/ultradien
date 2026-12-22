import { $ } from "../lib/dom.js";
import { toast } from "../ui/toast.js";

/* Installer l'appli : Chrome propose l'installation via l'événement beforeinstallprompt.
   Le bouton n'apparaît que lorsque l'installation est possible ; sinon la rangée explique où la trouver. */
let installEvt = null;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
export function renderInstall() {
  const b = $("#install-btn"),
    box = $("#install-box"),
    act = $("#install-actions");
  if (!b) return;
  b.hidden = !installEvt || standalone();
  if (!box) return;
  if (standalone()) {
    box.innerHTML = `<p>L'appli est installée sur cet appareil : elle s'ouvre seule, même hors ligne.</p>`;
    act.innerHTML = "";
    return;
  }
  if (installEvt) {
    box.innerHTML = `<p>Ajoute Ultradien à l'écran d'accueil : elle s'ouvrira comme une appli, en plein écran, même sans réseau.</p>`;
    act.innerHTML = `<button class="btn md" id="install-now" type="button">Installer l'appli</button>`;
    $("#install-now").onclick = doInstall;
    return;
  }
  box.innerHTML = `<p>Dans Chrome, ouvre le menu ⋮ en haut à droite, puis « Installer l'application », « Installer et créer un raccourci » ou « Ajouter à l'écran d'accueil ».</p><p id="install-diag" class="muted"></p>`;
  act.innerHTML = "";
  diagInstall();
}
/* Vérifie ce qui dépend du site (mode hors ligne actif, fichier d'appli lisible) pour distinguer un souci du site d'un réglage de l'appareil */
async function diagInstall() {
  const el = $("#install-diag");
  if (!el) return;
  const sw = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  let mf = false;
  try {
    const r = await fetch("manifest.webmanifest", { cache: "no-store" });
    mf = r.ok && !!(await r.json()).icons;
  } catch (e) {}
  if (!el.isConnected) return;
  el.textContent =
    sw && mf
      ? "Côté site, tout est prêt : mode hors ligne actif et fichier d'appli lu. Si Chrome ne propose aucune de ces options, c'est un réglage de la tablette : autorise Chrome à créer des raccourcis sur l'écran d'accueil (Paramètres › Applis › Chrome › Autorisations), vérifie que l'écran d'accueil par défaut est celui de Lenovo, ou passe par « Partager… »."
      : `Côté site, il manque encore : ${[sw ? "" : "le mode hors ligne (recharge la page une fois)", mf ? "" : "le fichier manifest.webmanifest"].filter(Boolean).join(" et ")}.`;
}
async function doInstall() {
  if (!installEvt) return;
  const e = installEvt;
  installEvt = null;
  try {
    e.prompt();
    const r = await e.userChoice;
    if (r && r.outcome === "accepted") toast("Installation lancée.");
  } catch (err) {}
  renderInstall();
}

export function initInstall() {
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvt = e;
    renderInstall();
  });
  addEventListener("appinstalled", () => {
    installEvt = null;
    renderInstall();
    toast("Ultradien est installée.");
  });
  $("#install-btn").onclick = doInstall;
  renderInstall();
}
