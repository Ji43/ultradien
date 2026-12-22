export const INKS = ["lav", "aqua", "butter", "mauve", "pista", "sable"];

export const CAPS = [5, 15, 30, 45, 60, 90],
  WARMS = [5, 7, 10];

export const MIN = 60000;

export const SERIES_MAX = 90,
  RITE_MS = 45000;

export const RATINGS = ["Dispersée", "Correcte", "Concentrée", "En flow"];

/* Bilan d'un bloc : niveau de concentration, causes de décrochage (comptées dans l'historique), note libre */
export const DEFAULT_CAUSES = [
  "Téléphone",
  "Mails, messages",
  "Collègue",
  "Fatigue",
  "Faim",
  "Bruit",
  "Pensées qui s'éparpillent",
  "Tâche floue",
];

/* « Autre » est toujours proposée en dernier et ne se retire pas ; les causes personnelles s'ajoutent avant elle */
export const OTHER = "Autre";
