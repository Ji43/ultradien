import { setMode } from "../actions/blocks.js";
import { addCause } from "../actions/review.js";
import { refresh } from "../app/render.js";
import { CAPS, WARMS } from "../constants.js";
import { $, escapeHtml } from "../lib/dom.js";
import { ambient, unlockAudio } from "../services/audio.js";
import { disableNotifications, enableNotifications, notify, notifyStatus } from "../services/notify.js";
import { ownCauses } from "../state/selectors.js";
import { saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";
import { confetti, confettiOn, setConfetti, systemReduces } from "../ui/confetti.js";
import { ICON } from "../ui/icons.js";
import { toast } from "../ui/toast.js";

/* Commande et explication selon ce que permet cet appareil */
function notifyControl() {
  const s = notifyStatus();
  if (s === "unsupported") return ["", "Ce navigateur ne les propose pas."];
  if (s === "blocked")
    return [
      "",
      "Bloquées par le navigateur. Autorise-les dans les réglages du site (icône à gauche de l'adresse), puis recharge.",
    ];
  const on = s === "on";
  return [
    `<span class="sw-row"><button type="button" class="switch" id="opt-notify" role="switch" aria-checked="${on}" aria-labelledby="l-notify"><span></span></button><span class="muted">${on ? "Activées sur cet appareil" : "Désactivées sur cet appareil"}</span></span>`,
    "Fin de cycle et fin de pause, même derrière une autre fenêtre. L'appli doit rester ouverte.",
  ];
}

async function toggleNotifications() {
  if (notifyStatus() === "on") disableNotifications();
  else if ((await enableNotifications()) === "on") notify("Notifications activées", "Voilà à quoi ressemblera l'alerte.");
  refresh("controls");
}

/* Réglages du bloc : repliés, une rangée par réglage (libellé au-dessus, commande dessous) */
export function renderSettings() {
  const lock = !!(state.active || state.rite),
    st = state.settings,
    short = st.cap <= 15,
    light = state.active ? !!state.active.light : state.mode === "light";
  const ms = $("#mode-switch"),
    cur = light ? "light" : "deep";
  if (ms.dataset.v !== cur + lock) {
    ms.dataset.v = cur + lock;
    ms.innerHTML = [
      ["deep", "Profond"],
      ["light", "Léger"],
    ]
      .map(
        ([k, l]) =>
          `<button type="button" data-mode-set="${k}" aria-pressed="${cur === k}" ${lock ? "disabled" : ""}>${l}</button>`,
      )
      .join("");
    ms.querySelectorAll("[data-mode-set]").forEach((b) => (b.onclick = () => setMode(b.dataset.modeSet)));
  }
  const ambName = { off: "sans ambiance", brown: "bruit brun", b40: "40 Hz" }[st.ambient || "off"];
  const summary = light
    ? `Chrono libre · ${ambName}`
    : `${st.cap} min · ${short ? "sans échauffement" : `échauffement ${st.warm} min`} · ${ambName}`;
  const seg = (attr, opts, cur, dis, label) =>
    `<span class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button type="button" data-${attr}="${v}" aria-pressed="${String(cur) === String(v)}" ${dis ? "disabled" : ""}>${l}</button>`).join("")}</span>`;
  const item = (label, control, note, id) =>
    `<div class="set-item"><div class="set-label"><span${id ? ` id="${id}"` : ""}>${label}</span>${note ? `<small>${note}</small>` : ""}</div>${control ? `<div class="set-ctl">${control}</div>` : ""}</div>`;
  const amb = st.ambient || "off";
  $("#settings").innerHTML =
    `<details class="acc" id="set-panel" ${ui.setOpen ? "open" : ""}><summary><span>Réglages du bloc</span><span class="set-sum">${summary}</span></summary>
    <div class="set-list">
      ${
        light
          ? item("Mode léger", "", "Chrono qui monte, sans plafond. À l'arrêt, la pause vaut 1/4 du temps travaillé.")
          : `
      ${item(
        "Durée du cycle",
        seg(
          "cap",
          CAPS.map((v) => [v, v]),
          st.cap,
          lock,
          "Durée du cycle en minutes",
        ) + `<span class="unit">min</span>`,
        "5 ou 15 min pour démarrer en douceur",
      )}
      ${item(
        "Échauffement",
        short
          ? `<span class="muted">Aucun pour un bloc court</span>`
          : seg(
              "warm",
              WARMS.map((v) => [v, v]),
              st.warm,
              lock,
              "Échauffement en minutes",
            ) + `<span class="unit">min</span>`,
      )}
      ${item("Rituel d'entrée", `<span class="sw-row"><button type="button" class="switch" id="opt-rite" role="switch" aria-checked="${st.ritual !== false}" aria-labelledby="l-rite" ${lock ? "disabled" : ""}><span></span></button><span class="muted">${st.ritual !== false ? "Activé" : "Désactivé"}</span></span>`, "45 s à fixer un point avant le bloc", "l-rite")}
      ${item(
        "Budget profond par jour",
        seg(
          "budget",
          [60, 120, 180, 240].map((v) => [v, `${v / 60} h`]),
          st.deepBudget || 120,
          false,
          "Budget profond par jour",
        ),
      )}`
      }
      ${item(
        "Son d'ambiance",
        seg(
          "amb",
          [
            ["off", "Aucun"],
            ["brown", "Bruit brun"],
            ["b40", "40 Hz"],
          ],
          amb,
          false,
          "Son d'ambiance",
        ),
        amb === "b40" ? "Au casque : l'effet vient de l'écart entre les oreilles" : "",
      )}
      ${
        amb !== "off"
          ? item(
              "Durée et volume du son",
              seg(
                "amb-stop",
                [
                  ["5", "5 premières min"],
                  ["bloc", "Tout le bloc"],
                ],
                st.ambStop || "bloc",
                false,
                "Durée du son",
              ) +
                `<input type="range" id="amb-vol" min="5" max="100" value="${st.ambVol ?? 50}" aria-label="Volume"><span class="unit num" id="amb-vol-v">${st.ambVol ?? 50} %</span>`,
            )
          : ""
      }
      ${item("Notifications", ...notifyControl(), "l-notify")}
      ${item(
        "Confettis",
        `<span class="sw-row"><button type="button" class="switch" id="opt-confetti" role="switch" aria-checked="${confettiOn()}" aria-labelledby="l-confetti"><span></span></button><span class="muted">${confettiOn() ? "Activés sur cet appareil" : "Désactivés sur cet appareil"}</span></span>`,
        confettiOn() || !systemReduces()
          ? "À la fin de chaque bloc d'au moins une minute"
          : "Ton système demande de réduire les animations. Tu peux les activer quand même.",
        "l-confetti",
      )}
      ${item(
        "Causes de décrochage",
        `<span class="chips" style="justify-content:flex-start">${ownCauses()
          .map(
            (c) =>
              `<button type="button" class="chip tag" data-cause-del="${escapeHtml(c)}" aria-label="Retirer la cause ${escapeHtml(c)}">${escapeHtml(c)}${ICON.x}</button>`,
          )
          .join(
            "",
          )}<form class="cause-add-form" id="cause-set-form" autocomplete="off"><input class="input" id="cause-set-in" maxlength="30" placeholder="Ajouter une cause" aria-label="Ajouter une cause de décrochage"><button class="btn quiet md" type="submit">Ajouter</button></form></span>`,
        "Proposées à la fin de chaque bloc, suivies de « Autre ». Touche une cause pour la retirer.",
      )}
    </div></details>`;
  $("#set-panel").ontoggle = (e) => {
    ui.setOpen = e.target.open;
  };
  const set = (k, v) => {
    st[k] = v;
    saveState();
    refresh("dial");
    refresh("controls");
  };
  const on = (sel, fn) =>
    $("#settings")
      .querySelectorAll(sel)
      .forEach((b) => (b.onclick = () => fn(b)));
  on("[data-cap]", (b) => set("cap", +b.dataset.cap));
  on("[data-warm]", (b) => set("warm", +b.dataset.warm));
  on("[data-budget]", (b) => set("deepBudget", +b.dataset.budget));
  on("[data-amb-stop]", (b) => set("ambStop", b.dataset.ambStop));
  const cf = $("#cause-set-form");
  if (cf)
    cf.onsubmit = (e) => {
      e.preventDefault();
      const v = $("#cause-set-in").value,
        n = addCause(v);
      if (n) {
        refresh("controls");
        toast(`Cause « ${n} » ajoutée.`);
        const i = $("#cause-set-in");
        if (i) i.focus();
      }
    };
  on("[data-cause-del]", (b) => {
    const c = b.dataset.causeDel;
    state.settings.causes = ownCauses().filter((x) => x !== c);
    saveState();
    refresh("controls");
    toast(`Cause « ${c} » retirée de la liste. Les blocs déjà notés la gardent.`);
  });
  const nt = $("#opt-notify");
  if (nt) nt.onclick = toggleNotifications;
  const ct = $("#opt-confetti");
  if (ct)
    ct.onclick = () => {
      setConfetti(!confettiOn());
      refresh("controls");
      confetti(); // aperçu, seulement si on vient de les activer
    };
  const rt = $("#opt-rite");
  if (rt) rt.onclick = () => set("ritual", st.ritual === false);
  on("[data-amb]", (b) => {
    unlockAudio();
    const k = b.dataset.amb;
    set("ambient", k);
    if (state.active) {
      if (k === "off") ambient.stop();
      else ambient.start(k);
    } else if (k !== "off") {
      ambient.start(k);
      clearTimeout(ui.ambPrev);
      ui.ambPrev = setTimeout(() => {
        if (!state.active) ambient.stop();
      }, 4000);
      toast("Aperçu de 4 secondes. Le son démarrera avec le bloc.");
    } else ambient.stop();
  });
  const vol = $("#amb-vol");
  if (vol) {
    vol.oninput = () => {
      ambient.setVolume(+vol.value);
      $("#amb-vol-v").textContent = `${vol.value} %`;
    };
    vol.onchange = () => {
      st.ambVol = +vol.value;
      saveState();
    };
  }
}
