import { toast } from "../ui/toast.js";

/* Mode hors ligne et mises à jour. Le service worker (sw.js) est fabriqué par vite-plugin-pwa : il garde tous les
   fichiers de l'appli en cache et change à chaque publication. Le navigateur le vérifie à l'ouverture et au retour
   sur l'appli ; quand une nouvelle version prend la main, la page se recharge d'elle-même (sauf pendant une saisie). */
const FLAG = "ultradien.updated";

function onNewVersion() {
  const typing = document.activeElement && document.activeElement.matches("input,textarea");
  if (!typing) return reload();
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) reload();
    },
    { once: true },
  );
}

let reloading = false;
function reload() {
  if (reloading) return;
  reloading = true;
  try {
    sessionStorage.setItem(FLAG, "1");
  } catch {
    /* le message de mise à jour est facultatif */
  }
  location.reload();
}

/* Les versions 1 à 27 rangeaient l'appli dans des caches « ultradien-vN » : on les libère une fois le nouveau en place */
async function dropOldCaches() {
  const keys = await caches.keys();
  if (keys.some((k) => k.startsWith("workbox-precache")))
    await Promise.all(keys.filter((k) => k.startsWith("ultradien-")).map((k) => caches.delete(k)));
}

export function initUpdates() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker,
    hadController = !!sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (hadController) onNewVersion();
  }); // première installation : rien à recharger
  sw.register("sw.js", { updateViaCache: "none" })
    .then((registration) => {
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
      return sw.ready;
    })
    .then(dropOldCaches)
    .catch(() => {});
  try {
    if (sessionStorage.getItem(FLAG)) {
      sessionStorage.removeItem(FLAG);
      setTimeout(() => toast("Appli mise à jour."), 600);
    }
  } catch {
    /* idem */
  }
}
