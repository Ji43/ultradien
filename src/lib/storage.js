/* localStorage peut être plein ou interdit : ces accès n'échouent jamais bruyamment */
export function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function readJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* sans stockage, l'appli continue en mémoire */
  }
}
