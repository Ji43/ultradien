import { $ } from "../lib/dom.js";
import { formatHour } from "../lib/time.js";
import { syncStatus } from "../services/sync.js";

/* Pastille d'état, en haut à droite : [couleur, texte] */
function label({ configured, account, running, online, error, waiting, last }) {
  if (!configured) return ["ground", "Enregistré sur cet appareil"];
  if (!account) return ["ground", "Synchro non connectée"];
  if (running) return ["gray-2", "Synchronisation…"];
  if (!online) return ["ground", waiting ? "Hors ligne, synchro en attente" : "Hors ligne"];
  if (error) return ["danger", "Synchro en échec"];
  if (waiting) return ["gray-2", "Modifications à envoyer (dans 30 s)"];
  if (last) return ["ink", `Synchronisé à ${formatHour(last)}`];
  return ["ground", "Synchro en attente"];
}

export function renderStatus() {
  const [color, text] = label(syncStatus());
  $("#status").innerHTML = `<i class="pinhead" style="--c:var(--${color})"></i><span>${text}</span>`;
}
