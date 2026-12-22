/* Les vues sont redessinées en entier : on remet le focus clavier sur l'élément équivalent après chaque rendu */
export function focusKey() {
  const a = document.activeElement;
  if (!a || a === document.body || !a.closest("#controls,#settings,#groups,#view-hist,#view-notes,.picker")) return null;
  if (a.id) return "#" + CSS.escape(a.id);
  for (const at of a.attributes)
    if (at.name.startsWith("data-") && at.name !== "data-arm") return `[${at.name}="${CSS.escape(at.value)}"]`;
  return null;
}

export const keepFocus = (fn) =>
  function (...args) {
    const k = focusKey(),
      r = fn.apply(this, args);
    if (k && (document.activeElement === document.body || !document.activeElement)) {
      const el = document.querySelector(k);
      if (el && !el.disabled) el.focus({ preventScroll: true });
    }
    return r;
  };
