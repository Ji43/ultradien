/* ---------- Appli installable : synchronisation Supabase (hors ligne d'abord) ---------- */
const CFG = window.ULTRADIEN_CONFIG || {};
const SB = String(CFG.supabaseUrl || "").trim().replace(/\/+$/, ""), KEY = String(CFG.supabaseAnonKey || "").trim();
const CONFIGURED = /^https?:\/\//.test(SB) && KEY.length > 20;
const SKEY = "ultradien.session", DKEY = "ultradien.dirty", LKEY = "ultradien.lastSync", KKEY = "ultradien.known";
let session = null, dirty = new Set(), syncing = false, syncErr = "", syncTimer = null, lastSync = 0, known = {}, again = false;
try{ known = JSON.parse(localStorage.getItem(KKEY) || "{}") || {}; }catch(e){}
try{ session = JSON.parse(localStorage.getItem(SKEY) || "null"); }catch(e){}
try{ dirty = new Set(JSON.parse(localStorage.getItem(DKEY) || "[]")); }catch(e){}
try{ lastSync = +localStorage.getItem(LKEY) || 0; }catch(e){}
const store = (k, v) => { try{ v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch(e){} };
const saveDirty = () => store(DKEY, JSON.stringify([...dirty]));
const saveKnown = () => store(KKEY, JSON.stringify(known));

/* Quand synchroniser : seulement quand c'est utile.
   - envoi : 30 s après la dernière modification (les rafales sont groupées), et tout de suite quand on quitte l'appli ;
   - réception : à l'ouverture, au retour sur l'appli après 5 min d'absence, au retour du réseau, ou sur demande ;
   - chaque synchro commence par une petite requête (identifiants et dates seulement) : les contenus ne sont
     téléchargés que pour les documents modifiés ailleurs. Aucune interrogation périodique. */
const PUSH_DELAY = 30000, STALE = 5*60000;
onPersist = id => { dirty.add(id); saveDirty(); setStatus(); scheduleSync(PUSH_DELAY); };
function scheduleSync(ms){ clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, ms); }

/* JSON canonique : Postgres réordonne les clés, on compare à clés triées */
const canon = v => Array.isArray(v) ? `[${v.map(canon).join(",")}]` : (v && typeof v === "object") ? `{${Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",")}}` : JSON.stringify(v === undefined ? null : v);

async function authCall(path, body){
  const r = await fetch(`${SB}/auth/v1/${path}`, { method:"POST", headers:{ apikey:KEY, "Content-Type":"application/json" }, body:JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if(!r.ok){ const e = new Error(j.error_description || j.msg || j.message || "auth"); e.status = r.status; throw e; }
  return j;
}
function keepSession(j){
  session = { access:j.access_token, refresh:j.refresh_token, exp:Date.now() + ((j.expires_in || 3600) - 90)*1000, email:(j.user && j.user.email) || (session && session.email) || "" };
  store(SKEY, JSON.stringify(session));
}
function dropSession(){ session = null; store(SKEY, null); known = {}; saveKnown(); }
async function accessToken(force){
  if(!session) return null;
  if(force || Date.now() > session.exp){
    try{ keepSession(await authCall("token?grant_type=refresh_token", { refresh_token:session.refresh })); }
    catch(e){ if(e.status === 400 || e.status === 401){ dropSession(); syncErr = "Session expirée : reconnecte-toi."; } throw e; }
  }
  return session.access;
}
async function rest(method, query, body, retried){
  const t = await accessToken(false);
  const r = await fetch(`${SB}/rest/v1/ultradien_docs${query}`, { method, keepalive: document.hidden && !!body && JSON.stringify(body).length < 60000,
    headers:{ apikey:KEY, Authorization:`Bearer ${t}`, "Content-Type":"application/json", Prefer:"resolution=merge-duplicates,return=representation" },
    body: body ? JSON.stringify(body) : undefined });
  if(r.status === 401 && !retried){ await accessToken(true); return rest(method, query, body, true); }
  if(!r.ok){ const e = new Error(`HTTP ${r.status}`); e.status = r.status; throw e; }
  return r.json().catch(() => []);
}

/* Fusion : listes par identifiant (la modification la plus récente gagne), blocs réunis sans doublon */
function mergeById(mine, theirs){
  const map = new Map((mine || []).map(x => [x.id, x]));
  for(const t of theirs || []){ const m = map.get(t.id); if(!m || (t.upd || 0) > (m.upd || 0)) map.set(t.id, t); }
  return [...map.values()];
}
function mergeRemoteState(r){
  unionDeleted(r.deleted);
  S.projects = mergeById(S.projects, r.projects); S.projects.forEach(fixInk);
  S.tasks = mergeById(S.tasks, r.tasks);
  if((r.updAt || 0) > (S.updAt || 0)){
    S.settings = Object.assign(blank().settings, r.settings || S.settings); S.active = r.active || null; S.pause = r.pause || null;
    S.chain = r.chain || null; S.review = r.review || null; S.rite = r.rite || null; S.mode = r.mode || S.mode; S.dayEnd = r.dayEnd || null;
    S.currentTaskId = r.currentTaskId || S.currentTaskId; S.updAt = r.updAt;
  }
  const le = Math.max(S.lastExport || 0, r.lastExport || 0); S.lastExport = le || null;
}
function mergeRemoteLog(k, r){
  const m = mergeSessions((LOGS[k] || {}).sessions, r && r.sessions);
  if(m.changed) LOGS[k] = { sessions:m.list };
}

async function syncNow(){
  clearTimeout(syncTimer);
  if(!CONFIGURED || !session) { setStatus(); return; }
  if(syncing){ again = true; return; }
  if(!navigator.onLine){ setStatus(); return; }
  syncing = true; setStatus();
  try{
    const docs = () => ({ state:stateBody(), notes:NOTES, ...LOGS });
    const before = {}; for(const [k,v] of Object.entries(docs())) before[k] = canon(v);
    // 1. petite requête : quels documents ont changé ailleurs ?
    const heads = await rest("GET", "?select=id,updated_at");
    if(!Object.keys(known).length){ const there = new Set(heads.map(h => h.id)); Object.keys(before).forEach(k => { if(!there.has(k)) dirty.add(k); }); }   // premier passage sur cet appareil
    const changed = heads.filter(h => known[h.id] !== h.updated_at).map(h => h.id);
    const remote = {};
    if(changed.length){
      const rows = await rest("GET", `?select=id,body,updated_at&id=in.(${changed.map(id => `"${id}"`).join(",")})`);
      for(const row of rows){ remote[row.id] = row.body; known[row.id] = row.updated_at; }
      if(remote.state) mergeRemoteState(remote.state);
      for(const k of Object.keys(remote)) if(/^log-\d{4}-\d{2}$/.test(k)) mergeRemoteLog(k, remote[k]);
      if(remote.notes) mergeNotes(remote.notes);
      purgeDeleted();
      saveLocal();
    }
    // 2. envoi : ce qui a été modifié ici, ou ce que la fusion a fait évoluer
    const now = new Date().toISOString(), cur = docs(), out = [];
    for(const [k,v] of Object.entries(cur)){
      const c = canon(v);
      const needs = dirty.has(k) || (k in remote ? canon(remote[k]) !== c : c !== before[k]);
      if(needs) out.push({ id:k, body:v, updated_at:now });
    }
    if(out.length){ const back = await rest("POST", "?on_conflict=user_id,id&select=id,updated_at", out); for(const h of back || []) known[h.id] = h.updated_at; }
    saveKnown(); dirty.clear(); saveDirty();
    lastSync = Date.now(); store(LKEY, String(lastSync)); syncErr = "";
    if(changed.length && Object.keys(cur).some(k => canon(cur[k]) !== before[k])){
      if(!ui.editing && !(document.activeElement && document.activeElement.closest("#add-form,#newproj-form,#sync-form"))) render();
      else { renderPillow(); renderControls(); }
    }
  }catch(e){
    if(!syncErr) syncErr = e.status === 404 ? "Table introuvable : vérifie l'étape SQL du guide." : "Synchro impossible pour l'instant, nouvel essai bientôt.";
    if(session && dirty.size) scheduleSync(3*60000);
  }finally{ syncing = false; setStatus(); renderSync(); if(again){ again = false; if(dirty.size) scheduleSync(2000); } }
}

/* Statut et panneau de synchronisation */
const hhmm = t => new Date(t).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit" });
setStatus = function(){
  const el = $("#status"); let c = "ground", t;
  if(!CONFIGURED) t = "Enregistré sur cet appareil";
  else if(!session){ t = "Synchro non connectée"; c = "ground"; }
  else if(syncing){ t = "Synchronisation…"; c = "gray-2"; }
  else if(!navigator.onLine) t = dirty.size ? "Hors ligne, synchro en attente" : "Hors ligne";
  else if(syncErr){ t = "Synchro en échec"; c = "danger"; }
  else if(dirty.size){ t = "Modifications à envoyer (dans 30 s)"; c = "gray-2"; }
  else if(lastSync){ t = `Synchronisé à ${hhmm(lastSync)}`; c = "ink"; }
  else t = "Synchro en attente";
  el.innerHTML = `<i class="pinhead" style="--c:var(--${c})"></i><span>${t}</span>`;
};
/* Le panneau n'est redessiné que si son état change : sinon, sur tablette, l'ouverture du clavier
   (qui redimensionne la page) recréait le formulaire et fermait aussitôt le clavier. */
let syncKey = "";
function renderSync(){
  const box = $("#sync-box"), act = $("#sync-actions"), slot = $("#sync-form-slot"); if(!box) return;
  const key = JSON.stringify([CONFIGURED, session ? session.email : null, syncing, syncErr, lastSync]);
  if(key === syncKey && box.innerHTML) return;
  syncKey = key;
  slot.hidden = true; slot.innerHTML = ""; act.innerHTML = "";
  if(!CONFIGURED){
    box.innerHTML = `<p>Pas encore réglée : renseigne l'adresse et la clé de ton projet Supabase dans le fichier config.js (voir le guide). En attendant, tout reste enregistré sur cet appareil.</p>`;
    return;
  }
  if(!session){
    box.innerHTML = `<p>Connecte-toi avec le compte créé dans Supabase : tes données passeront entre le PC et la tablette dès qu'il y a du réseau.</p>${syncErr ? `<p class="err">${esc(syncErr)}</p>` : ""}`;
    slot.hidden = false;
    slot.innerHTML = `<form id="sync-form" autocomplete="on" style="display:flex;gap:10px;flex-wrap:wrap">
        <input class="input" id="sync-email" type="email" placeholder="Adresse e-mail" aria-label="Adresse e-mail" autocomplete="username" required value="${esc(ui.syncEmail || "")}" style="flex:1 1 220px">
        <input class="input" id="sync-pass" type="password" placeholder="Mot de passe" aria-label="Mot de passe" autocomplete="current-password" required style="flex:1 1 180px">
        <button class="btn md" type="submit">Se connecter</button>
      </form>`;
    $("#sync-form").onsubmit = async e => {
      e.preventDefault(); ui.syncEmail = $("#sync-email").value.trim(); const btn = e.target.querySelector("button"); btn.disabled = true; btn.textContent = "Connexion…";
      try{ keepSession(await authCall("token?grant_type=password", { email:$("#sync-email").value.trim(), password:$("#sync-pass").value })); syncErr = ""; toast("Connecté. Synchronisation en cours."); renderSync(); syncNow(); }
      catch(err){ syncErr = err.status === 400 ? "E-mail ou mot de passe incorrect." : "Connexion impossible : vérifie le réseau et config.js."; renderSync(); setStatus(); }
    };
    return;
  }
  box.innerHTML = `<p>Compte : ${esc(session.email || "ton compte")}.${lastSync ? ` Dernière synchronisation à ${hhmm(lastSync)}.` : ""}</p>${syncErr ? `<p class="err">${esc(syncErr)}</p>` : ""}`;
  act.innerHTML = `<button class="btn md" id="sync-now" type="button" ${syncing ? "disabled" : ""}>Synchroniser maintenant</button><button class="btn quiet md" id="sync-out" type="button">Se déconnecter</button>`;
  $("#sync-now").onclick = syncNow;
  $("#sync-out").onclick = () => { dropSession(); syncErr = ""; setStatus(); renderSync(); toast("Déconnecté. Les données restent sur cet appareil."); };
}
const _renderHist = renderHist;
renderHist = function(){ _renderHist(); renderSync(); };
const stale = () => Date.now() - lastSync > STALE;
window.addEventListener("online", () => { setStatus(); if(session && (dirty.size || stale())) syncNow(); });
window.addEventListener("offline", setStatus);
document.addEventListener("visibilitychange", () => {
  if(!session) return;
  if(document.hidden){ if(dirty.size) syncNow(); }          // on quitte l'appli : on envoie ce qui attend
  else if(stale()) scheduleSync(300);                         // retour après une absence : on récupère
});
window.addEventListener("pagehide", () => { if(session && dirty.size) syncNow(); });
/* Installer l'appli : Chrome propose l'installation via l'événement beforeinstallprompt.
   Le bouton n'apparaît que lorsque l'installation est possible ; sinon la rangée explique où la trouver. */
let installEvt = null;
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function renderInstall(){
  const b = $("#install-btn"), box = $("#install-box"), act = $("#install-actions"); if(!b) return;
  b.hidden = !installEvt || standalone();
  if(!box) return;
  if(standalone()){ box.innerHTML = `<p>L'appli est installée sur cet appareil : elle s'ouvre seule, même hors ligne.</p>`; act.innerHTML = ""; return; }
  if(installEvt){ box.innerHTML = `<p>Ajoute Ultradien à l'écran d'accueil : elle s'ouvrira comme une appli, en plein écran, même sans réseau.</p>`;
    act.innerHTML = `<button class="btn md" id="install-now" type="button">Installer l'appli</button>`; $("#install-now").onclick = doInstall; return; }
  box.innerHTML = `<p>Dans Chrome, ouvre le menu ⋮ en haut à droite, puis « Installer l'application », « Installer et créer un raccourci » ou « Ajouter à l'écran d'accueil ».</p><p id="install-diag" class="muted"></p>`; act.innerHTML = "";
  diagInstall();
}
/* Vérifie ce qui dépend du site (mode hors ligne actif, fichier d'appli lisible) pour distinguer un souci du site d'un réglage de l'appareil */
async function diagInstall(){
  const el = $("#install-diag"); if(!el) return;
  const sw = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
  let mf = false; try{ const r = await fetch("manifest.webmanifest", { cache:"no-store" }); mf = r.ok && !!(await r.json()).icons; }catch(e){}
  if(!el.isConnected) return;
  el.textContent = sw && mf
    ? "Côté site, tout est prêt : mode hors ligne actif et fichier d'appli lu. Si Chrome ne propose aucune de ces options, c'est un réglage de la tablette : autorise Chrome à créer des raccourcis sur l'écran d'accueil (Paramètres › Applis › Chrome › Autorisations), vérifie que l'écran d'accueil par défaut est celui de Lenovo, ou passe par « Partager… »."
    : `Côté site, il manque encore : ${[sw ? "" : "le mode hors ligne (recharge la page une fois)", mf ? "" : "le fichier manifest.webmanifest"].filter(Boolean).join(" et ")}.`;
}
async function doInstall(){
  if(!installEvt) return; const e = installEvt; installEvt = null;
  try{ e.prompt(); const r = await e.userChoice; if(r && r.outcome === "accepted") toast("Installation lancée."); }catch(err){}
  renderInstall();
}
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; renderInstall(); });
window.addEventListener("appinstalled", () => { installEvt = null; renderInstall(); toast("Ultradien est installée."); });
{ const b = $("#install-btn"); if(b) b.onclick = doInstall; }
renderInstall();

/* Mises à jour de l'appli : le navigateur vérifie sw.js à chaque ouverture et au retour sur l'appli.
   Quand une nouvelle version prend la main, la page se recharge d'elle-même (sauf pendant une saisie). */
if("serviceWorker" in navigator && /^https?:$/.test(location.protocol)){
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  const reloadNow = () => { if(reloaded) return; reloaded = true; try{ sessionStorage.setItem("ultradien.updated", "1"); }catch(e){} location.reload(); };
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if(!hadController) return;                                   // première installation : rien à recharger
    const busy = () => document.activeElement && document.activeElement.matches("input,textarea");
    if(!busy()) reloadNow();
    else document.addEventListener("visibilitychange", () => { if(document.hidden) reloadNow(); }, { once:true });
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache:"none" }).then(reg => {
    document.addEventListener("visibilitychange", () => { if(!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  try{ if(sessionStorage.getItem("ultradien.updated")){ sessionStorage.removeItem("ultradien.updated"); setTimeout(() => toast("Appli mise à jour."), 600); } }catch(e){}
}
setStatus(); renderSync(); if(session) syncNow();
