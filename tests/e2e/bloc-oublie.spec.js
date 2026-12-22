import { deepBlock, expect, lightBlock, MIN, seed, stored, storedSessions, test } from "./helpers.js";

/* Bloc resté ouvert pendant que l'appli était fermée : la question à la réouverture et ses réponses */
const HOUR = 60;
const seenAfter = (blockAge, minutes) => Date.now() - blockAge * MIN + minutes * MIN;

test("« Arrêté vers… » enregistre jusqu'à la fermeture, sans confettis", async ({ page }) => {
  await seed(page, { state: { active: lightBlock(5 * HOUR) }, seen: seenAfter(5 * HOUR, 20) });
  await page.goto("/");
  await expect(page.locator("#b-stop")).toHaveCount(0);
  await page.click("#st-at");
  const [s] = await storedSessions(page);
  expect(Math.round(s.ms / MIN)).toBe(20);
  expect(s.mode).toBe("light");
  await expect(page.locator("#confetti")).toHaveCount(0);
});

for (const [button, minutes] of [
  ["#st-at", 30],
  ["#st-cap", 90],
  ["#st-now", 180],
])
  test(`bloc profond oublié : ${button} enregistre ${minutes} min`, async ({ page }) => {
    await seed(page, { state: { active: deepBlock(3 * HOUR) }, seen: seenAfter(3 * HOUR, 30) });
    await page.goto("/");
    await page.click(button);
    expect(Math.round((await storedSessions(page))[0].ms / MIN)).toBe(minutes);
  });

test("« Ne pas l'enregistrer » ne compte rien", async ({ page }) => {
  await seed(page, { state: { active: lightBlock(5 * HOUR) }, seen: seenAfter(5 * HOUR, 20) });
  await page.goto("/");
  await page.click("#st-drop");
  expect(await storedSessions(page)).toEqual([]);
  expect((await stored(page)).S.active).toBeNull();
});

test("pas de question si l'appli était ouverte, ni pour un bloc d'un autre appareil", async ({ page, context }) => {
  await seed(page, { state: { active: lightBlock(5 * HOUR) }, seen: Date.now() - MIN });
  await page.goto("/");
  await expect(page.locator("#b-stop")).toBeVisible();
  await expect(page.locator(".stale")).toHaveCount(0);

  const other = await context.newPage();
  await seed(other, { state: { active: lightBlock(5 * HOUR, { dev: "autre" }) }, seen: seenAfter(5 * HOUR, 20) });
  await other.goto("/");
  await expect(other.locator("#b-stop")).toBeVisible();
  await expect(other.locator(".stale")).toHaveCount(0);
});
