/* Un bloc terminé, tel qu'il entre dans l'historique. En profond, `cap` est la durée choisie : `ms` peut la dépasser.
   Les blocs d'avant décembre 2026 portent aussi un champ `recenters` (fonction retirée) : il est ignoré. */
export function toSession(block, end) {
  const base = { id: block.id, taskId: block.taskId, start: block.start, end, ms: end - block.start };
  return block.light ? { ...base, mode: "light" } : { ...base, mode: "deep", cap: block.cap, chained: (block.base || 0) > 0 };
}
