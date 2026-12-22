import { $, escapeHtml } from "../lib/dom.js";
import { formatHour } from "../lib/time.js";
import { connect, disconnect, syncNow, syncStatus } from "../services/sync.js";
import { ui } from "../state/ui.js";
import { toast } from "../ui/toast.js";

/* Le panneau n'est redessiné que si son état change : sinon, sur tablette, l'ouverture du clavier
   (qui redimensionne la page) recréait le formulaire et fermait aussitôt le clavier. */
let drawn = "";

const problem = (error) => (error ? `<p class="err">${escapeHtml(error)}</p>` : "");

export function renderSyncPanel() {
  const s = syncStatus(),
    box = $("#sync-box"),
    actions = $("#sync-actions"),
    slot = $("#sync-form-slot");
  const key = JSON.stringify([s.configured, s.account ? s.account.email : null, s.running, s.error, s.last]);
  if (key === drawn) return;
  drawn = key;
  slot.hidden = true;
  slot.innerHTML = "";
  actions.innerHTML = "";

  if (!s.configured) {
    box.innerHTML = `<p>Pas encore réglée sur ce site. En attendant, tout reste enregistré sur cet appareil.</p>`;
  } else if (!s.account) {
    box.innerHTML = `<p>Connecte-toi avec le compte créé dans Supabase : tes données passeront entre le PC et la tablette dès qu'il y a du réseau.</p>${problem(s.error)}`;
    slot.hidden = false;
    slot.innerHTML = `<form id="sync-form" autocomplete="on" style="display:flex;gap:10px;flex-wrap:wrap">
        <input class="input" id="sync-email" type="email" placeholder="Adresse e-mail" aria-label="Adresse e-mail" autocomplete="username" required value="${escapeHtml(ui.syncEmail || "")}" style="flex:1 1 220px">
        <input class="input" id="sync-pass" type="password" placeholder="Mot de passe" aria-label="Mot de passe" autocomplete="current-password" required style="flex:1 1 180px">
        <button class="btn md" type="submit">Se connecter</button>
      </form>`;
    $("#sync-form").onsubmit = onSignIn;
  } else {
    box.innerHTML = `<p>Compte : ${escapeHtml(s.account.email || "ton compte")}.${s.last ? ` Dernière synchronisation à ${formatHour(s.last)}.` : ""}</p>${problem(s.error)}`;
    actions.innerHTML = `<button class="btn md" id="sync-now" type="button" ${s.running ? "disabled" : ""}>Synchroniser maintenant</button><button class="btn quiet md" id="sync-out" type="button">Se déconnecter</button>`;
    $("#sync-now").onclick = syncNow;
    $("#sync-out").onclick = () => {
      disconnect();
      toast("Déconnecté. Les données restent sur cet appareil.");
    };
  }
}

async function onSignIn(e) {
  e.preventDefault();
  const button = e.target.querySelector("button"),
    password = $("#sync-pass").value;
  ui.syncEmail = $("#sync-email").value.trim();
  button.disabled = true;
  button.textContent = "Connexion…";
  drawn = ""; // même erreur deux fois de suite : le formulaire doit revenir
  if (await connect(ui.syncEmail, password)) toast("Connecté. Synchronisation en cours.");
}
