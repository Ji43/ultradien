import { test as base, expect } from "@playwright/test";

export const MIN = 60000;
export { expect };

/* Chaque page : aucune requête vers l'extérieur (jamais la vraie base Supabase), et aucune erreur JavaScript tolérée */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
    const errors = [];
    context.on("page", (page) => page.on("pageerror", (e) => errors.push(e.message)));
    await use(context);
    expect(errors, "erreurs JavaScript").toEqual([]);
  },
});

export const monthOf = (t) => `log-${new Date(t).getFullYear()}-${String(new Date(t).getMonth() + 1).padStart(2, "0")}`;

export const session = (id, start, minutes, more = {}) => ({
  id,
  taskId: "t1",
  start,
  end: start + minutes * MIN,
  ms: minutes * MIN,
  recenters: 0,
  ...more,
});

/* Remplit le stockage avant le premier chargement (et seulement le premier : un rechargement garde ce que l'appli a écrit) */
export async function seed(page, { state = {}, sessions = [], notes = [], seen, welcomed = true } = {}) {
  const S = {
    projects: [{ id: "p1", name: "Arabe", ink: "lav", upd: 1 }],
    tasks: [
      { id: "t1", name: "Leçon de grammaire", projectId: "p1", upd: 1 },
      { id: "t2", name: "Courriers", projectId: null, upd: 1, mode: "light" },
    ],
    currentTaskId: "t1",
    settings: { cap: 90, warm: 7, ritual: false },
    ...state,
  };
  const LOGS = {};
  for (const s of sessions) (LOGS[monthOf(s.start)] ??= { sessions: [] }).sessions.push(s);
  await page.addInitScript(
    ([data, seenAt, today]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("ultradien.v1", data);
      if (seenAt) localStorage.setItem("ultradien.seen", String(seenAt));
      if (today) localStorage.setItem("ultradien.welcome", new Date().toLocaleDateString("sv-SE"));
    },
    [JSON.stringify({ S, LOGS, NOTES: { items: notes } }), seen, welcomed],
  );
}

export const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ultradien.v1")));
export const storedSessions = async (page) => Object.values((await stored(page)).LOGS).flatMap((l) => l.sessions);
export const deepBlock = (minutesAgo, more = {}) => ({
  id: "live",
  taskId: "t1",
  start: Date.now() - minutesAgo * MIN,
  cap: 90,
  warm: 7,
  base: 0,
  recenters: [],
  warmChimed: true,
  ...more,
});
export const lightBlock = (minutesAgo, more = {}) => deepBlock(minutesAgo, { light: true, cap: 0, warm: 0, ...more });
