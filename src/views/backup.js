import { backupJSON, mergeBackup } from "../actions/backup.js";
import { refresh, render } from "../app/render.js";
import { saveState, state } from "../state/store.js";
import { $ } from "../lib/dom.js";
import { toast } from "../ui/toast.js";

/* Sauvegarde : le fichier part dans les téléchargements, l'import est fusionné sans doublon */
function exportBackup() {
  const link = document.createElement("a"),
    url = URL.createObjectURL(new Blob([backupJSON()], { type: "application/json" }));
  link.href = url;
  link.download = `ultradien-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  state.lastExport = Date.now();
  saveState();
  refresh("carnet");
  toast("Sauvegarde enregistrée dans tes téléchargements.");
}

export function initBackup() {
  $("#import-file").onchange = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const added = mergeBackup(JSON.parse(await file.text()));
      render();
      toast(`Sauvegarde importée : ${added} bloc${added > 1 ? "s" : ""} ajouté${added > 1 ? "s" : ""}.`);
    } catch (err) {
      toast("Ce fichier n'est pas une sauvegarde Ultradien.");
    }
  };
  $("#export").onclick = exportBackup;
}
