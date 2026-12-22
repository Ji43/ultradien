/* Fusions sans perte, partagées par la synchronisation et l'import. Fonctions pures.
   Règle : listes par identifiant, la modification la plus récente (`upd`) gagne. */
const newer = (theirs, mine) => !mine || (theirs.upd || 0) > (mine.upd || 0);

export function mergeById(mine, theirs) {
  const map = new Map((mine || []).map((x) => [x.id, x]));
  for (const t of theirs || []) if (newer(t, map.get(t.id))) map.set(t.id, t);
  return [...map.values()];
}

export function mergeSessions(mine, theirs) {
  const map = new Map((mine || []).map((x) => [x.id, x]));
  let changed = false;
  for (const t of theirs || []) {
    if (!t || !t.id || !(t.ms > 0)) continue;
    if (newer(t, map.get(t.id))) {
      map.set(t.id, t);
      changed = true;
    }
  }
  return { list: [...map.values()].sort((a, b) => a.start - b.start), changed };
}

/* Une note supprimée devient une marque { id, del } : elle gagne comme n'importe quelle modification plus récente */
export function mergeNoteItems(mine, theirs) {
  const map = new Map((mine || []).map((n) => [n.id, n]));
  let changed = false;
  for (const t of theirs || []) {
    if (!t || !t.id) continue;
    if (newer(t, map.get(t.id))) {
      map.set(t.id, t);
      changed = true;
    }
  }
  return { list: [...map.values()], changed };
}

/* Identifiants supprimés : t = tâches, p = projets, s = blocs */
export function uniteDeleted(mine, theirs) {
  const out = {};
  for (const k of ["t", "p", "s"]) out[k] = [...new Set([...((mine || {})[k] || []), ...((theirs || {})[k] || [])])];
  return out;
}

/* JSON canonique : Postgres réordonne les clés, on compare à clés triées */
export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v)
      .sort()
      .filter((k) => v[k] !== undefined)
      .map((k) => JSON.stringify(k) + ":" + canonical(v[k]))
      .join(",")}}`;
  return JSON.stringify(v === undefined ? null : v);
}
