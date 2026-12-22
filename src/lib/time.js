import { MIN } from "../constants.js";

export const monthKey = (t) => {
  const d = new Date(t);
  return `log-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function weekStart(off = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + off * 7);
  return d.getTime();
}

export function formatDuration(ms) {
  const m = Math.round(ms / MIN);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60),
    r = m % 60;
  return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`;
}

export function formatClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export const keyDate = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const longDate = (k) => keyDate(k).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/* Historique : combien → sur quoi → pourquoi */
export const dateLabel = (t) => {
  const d = new Date(t);
  return `${d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })}, ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
};

export const dayKey = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const atTime = (t) => {
  const h = new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return dayKey(t) === dayKey(Date.now()) ? h : `${longDate(dayKey(t))} à ${h}`;
};

export const formatHour = (t) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
