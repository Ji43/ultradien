import { expect, seed, test } from "./helpers.js";

test.use({ serviceWorkers: "allow" });

test("après une première visite, l'appli s'ouvre et enregistre sans réseau", async ({ page, context }) => {
  await seed(page);
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await page.fill("#add-name", "Créée hors ligne");
  await page.click("#add-btn");
  await page.reload();
  await expect(page.locator("#groups")).toContainText("Créée hors ligne");
  expect(await page.evaluate(() => document.fonts.check('18px "Patrick Hand"'))).toBe(true);
});
