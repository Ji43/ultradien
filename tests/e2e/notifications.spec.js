import { deepBlock, expect, lightBlock, MIN, seed, test } from "./helpers.js";

/* Fausse API Notification : on note ce qui part et combien de fois l'autorisation est demandée */
const fake = (page, permission, answer = "granted") =>
  page.addInitScript(
    ([start, reply]) => {
      window.sent = [];
      window.asked = 0;
      window.Notification = class {
        static permission = start;
        static async requestPermission() {
          window.asked++;
          return (window.Notification.permission = reply);
        }
        constructor(title) {
          window.sent.push(title);
        }
      };
    },
    [permission, answer],
  );
const sent = (page) => page.evaluate(() => window.sent);

test("une seule alerte à la fin du cycle, une à la fin de la pause", async ({ page }) => {
  await page.clock.install();
  await fake(page, "granted");
  await seed(page, { state: { settings: { cap: 15, warm: 5, ritual: false } } });
  await page.goto("/");
  await page.click("#b-start");
  await page.clock.runFor(14 * MIN);
  expect(await sent(page)).toEqual([]);
  await page.clock.runFor(10 * MIN);
  expect(await sent(page)).toEqual(["Cycle terminé"]);
  await page.click("#b-end");
  await page.click("#b-pause");
  await page.clock.runFor(40 * MIN);
  expect(await sent(page)).toEqual(["Cycle terminé", "Pause terminée"]);
});

test("90 min en léger alertent, un bloc d'un autre appareil n'alerte pas", async ({ page, context }) => {
  await fake(page, "granted");
  await seed(page, { state: { active: lightBlock(91) }, seen: Date.now() });
  await page.goto("/");
  await expect.poll(() => sent(page)).toEqual(["90 min de travail léger"]);

  const other = await context.newPage();
  await fake(other, "granted");
  await seed(other, { state: { active: deepBlock(95, { dev: "autre" }) }, seen: Date.now() });
  await other.goto("/");
  await expect(other.locator(".phase")).toHaveText("Temps dépassé");
  await other.waitForTimeout(1500);
  expect(await sent(other)).toEqual([]);
});

test("autorisation demandée une seule fois, au premier bloc", async ({ page }) => {
  await fake(page, "default", "default");
  await seed(page);
  await page.goto("/");
  expect(await page.evaluate(() => window.asked)).toBe(0);
  for (let i = 0; i < 2; i++) {
    await page.click("#b-start");
    await page.click("#b-cancel");
    await page.click("#b-cancel");
  }
  expect(await page.evaluate(() => window.asked)).toBe(1);
});

test("le réglage active, coupe, et explique un blocage", async ({ page, context }) => {
  await fake(page, "default");
  await seed(page);
  await page.goto("/");
  await page.click("#set-panel summary");
  await page.click("#opt-notify");
  await expect(page.locator("#opt-notify")).toHaveAttribute("aria-checked", "true");
  expect(await sent(page)).toEqual(["Notifications activées"]);
  await page.click("#opt-notify");
  await expect(page.locator("#opt-notify")).toHaveAttribute("aria-checked", "false");

  const blocked = await context.newPage();
  await fake(blocked, "denied");
  await blocked.goto("/");
  await blocked.click("#set-panel summary");
  await expect(blocked.locator("#settings")).toContainText("Bloquées par le navigateur");
});

test.describe("pour de vrai, par le service worker", () => {
  test.use({ serviceWorkers: "allow", permissions: ["notifications"] });
  test("l'alerte s'affiche, puis disparaît quand on arrête le bloc", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.evaluate((block) => {
      const settings = { cap: 90, warm: 7, ritual: false };
      const S = { projects: [], tasks: [{ id: "t1", name: "Tâche", upd: 1 }], currentTaskId: "t1", settings, active: block };
      localStorage.setItem("ultradien.v1", JSON.stringify({ S, LOGS: {}, NOTES: { items: [] } }));
      localStorage.setItem("ultradien.seen", String(Date.now()));
      window.addEventListener("pagehide", () =>
        localStorage.setItem("ultradien.v1", JSON.stringify({ S, LOGS: {}, NOTES: { items: [] } })),
      );
    }, deepBlock(91));
    await page.reload();
    const shown = () =>
      page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => n.title));
    await expect.poll(shown).toEqual(["Cycle terminé"]);
    await page.click("#b-end");
    await expect.poll(shown).toEqual([]);
  });
});
