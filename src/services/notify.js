import { read, write } from "../lib/storage.js";

/* Notifications du système : fin de cycle, fin de pause. Le réglage et l'autorisation sont propres à chaque appareil,
   donc jamais synchronisés. Elles ne partent que si l'appli est ouverte, même derrière une autre fenêtre. */
const KEY = "ultradien.notify"; // "off" = coupées ici ; "asked" = autorisation déjà demandée au lancement d'un bloc
const TAG = "ultradien-minuteur";

/* "unsupported" | "blocked" (refusées dans le navigateur) | "off" | "on" */
export function notifyStatus() {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && read(KEY) !== "off" ? "on" : "off";
}

export async function enableNotifications() {
  if (notifyStatus() === "unsupported") return "unsupported";
  await Notification.requestPermission();
  write(KEY, Notification.permission === "granted" ? "on" : "asked");
  return notifyStatus();
}

export function disableNotifications() {
  write(KEY, "off");
  clearNotifications();
}

/* Au premier bloc lancé sur cet appareil : une seule demande, à partir d'un vrai clic */
export async function askOnce() {
  if (!("Notification" in window) || Notification.permission !== "default" || read(KEY)) return false;
  write(KEY, "asked");
  return (await enableNotifications()) === "on";
}

const registration = async () => (navigator.serviceWorker ? navigator.serviceWorker.getRegistration() : null);

export async function notify(title, body) {
  if (notifyStatus() !== "on") return;
  // elle reste à l'écran jusqu'à ce qu'on la ferme : c'est justement quand on est absorbé qu'on la raterait
  const options = { body, tag: TAG, renotify: true, requireInteraction: true, icon: "icons/icon-192.png", lang: "fr" };
  try {
    const sw = await registration();
    if (sw && sw.active) await sw.showNotification(title, options);
    else new Notification(title, options).onclick = () => window.focus();
  } catch {
    /* refusée par le système : le son et l'affichage restent */
  }
}

/* L'alerte n'a plus lieu d'être dès qu'on a agi */
export async function clearNotifications() {
  try {
    const sw = await registration();
    if (sw) for (const n of await sw.getNotifications({ tag: TAG })) n.close();
  } catch {
    /* rien à fermer */
  }
}
