import { refresh } from "../app/render.js";
import { causesList, currentReview, ownCauses, sessionOf } from "../state/selectors.js";
import { logs, persist, saveState, state } from "../state/store.js";
import { ui } from "../state/ui.js";

export function noteBlock(text) {
  const r = currentReview();
  if (!r) return;
  const s = sessionOf(r),
    t = String(text || "")
      .trim()
      .slice(0, 200);
  if (!s || (s.note || "") === t) return;
  if (t) s.note = t;
  else delete s.note;
  s.upd = Date.now();
  persist(r.month);
  if (ui.tab === "hist") refresh("carnet");
}

export function rateBlock(n) {
  const r = currentReview();
  if (!r) return;
  r.rating = r.rating === n ? null : n;
  const log = logs[r.month],
    s = log && (log.sessions || []).find((x) => x.id === r.sid);
  if (s) {
    if (r.rating) s.focus = r.rating;
    else delete s.focus;
    s.upd = Date.now();
    persist(r.month);
  }
  saveState();
  refresh("controls");
}

export function addCause(name) {
  name = String(name || "")
    .trim()
    .slice(0, 30);
  if (!name) return null;
  const ex = causesList().find((c) => c.toLowerCase() === name.toLowerCase());
  if (ex) return ex;
  state.settings.causes = [...ownCauses(), name];
  saveState();
  return name;
}

export function toggleCause(c, on) {
  const r = currentReview();
  if (!r) return;
  const s = sessionOf(r);
  if (!s) return;
  const set = new Set(s.causes || []);
  if (on === undefined ? !set.has(c) : on) set.add(c);
  else set.delete(c);
  if (set.size) s.causes = [...set];
  else delete s.causes;
  s.upd = Date.now();
  persist(r.month);
}
