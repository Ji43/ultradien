import { deepBlock, expect, lightBlock, MIN, seed, stored, storedSessions, test } from "./helpers.js";

test("ajouter une tâche, elle survit au rechargement", async ({ page }) => {
  await page.goto("/");
  await page.fill("#add-name", "Tâche de test");
  await page.click("#add-btn");
  await expect(page.locator("#groups")).toContainText("Tâche de test");
  await page.reload();
  await expect(page.locator("#groups")).toContainText("Tâche de test");
});

test("un bloc complet : départ, note, fin, bilan, pause", async ({ page }) => {
  await page.clock.install();
  await seed(page);
  await page.goto("/");
  await page.keyboard.press("Space");
  await page.clock.runFor(20 * MIN);
  await page.keyboard.press("n");
  await page.keyboard.type("Rappeler le support");
  await page.keyboard.press("Enter");
  await page.click("#b-end");
  await page.click("[data-rate='3']");
  const [s] = await storedSessions(page);
  expect(s).toMatchObject({ taskId: "t1", mode: "deep", focus: 3 });
  expect(Math.round(s.ms / MIN)).toBe(20);
  await page.click("#b-pause");
  await expect(page.locator("#rest-note")).toBeVisible();
  await page.click("#tab-notes");
  await expect(page.locator("#notes-list")).toContainText("Rappeler le support");
});

test("passé la durée choisie, le bloc continue de compter jusqu'à l'arrêt", async ({ page }) => {
  await page.clock.install();
  await seed(page, { state: { settings: { cap: 30, warm: 5, ritual: false } } });
  await page.goto("/");
  await page.click("#b-start");
  await page.clock.runFor(42 * MIN);
  await expect(page.locator(".phase")).toHaveText("Temps dépassé");
  await expect(page.locator("#dial-sub")).toContainText("30 min sont faites, plus 12 min");
  expect(await storedSessions(page)).toEqual([]);
  await page.click("#b-end");
  await expect(page.locator("#confetti")).toHaveCount(1);
  expect(Math.round((await storedSessions(page))[0].ms / MIN)).toBe(42);
  await page.click("#b-planned");
  const [s] = await storedSessions(page);
  expect(s.ms).toBe(30 * MIN);
  expect(s.end - s.start).toBe(30 * MIN);
  await expect(page.locator("#b-planned")).toHaveCount(0);
});

test("le mode zen ne garde que le minuteur, Échap en sort", async ({ page }) => {
  await seed(page, { state: { active: deepBlock(10) }, seen: Date.now() });
  await page.goto("/");
  await page.keyboard.press("z");
  await expect(page.locator(".bar")).toBeHidden();
  await expect(page.locator("#qnote")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".bar")).toBeVisible();
});

test("supprimer une tâche retire aussi son temps", async ({ page }) => {
  await seed(page, {
    sessions: [{ id: "s1", taskId: "t1", start: Date.now() - 3 * 3600000, end: 0, ms: 30 * MIN }],
  });
  await page.goto("/");
  await page.click("[data-menu=t1]");
  await page.click("[data-del-t=t1]");
  await page.click("[data-del-t=t1]");
  expect(await storedSessions(page)).toEqual([]);
  expect((await stored(page)).S.deleted.t).toEqual(["t1"]);
});

test("aucun débordement horizontal sur téléphone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seed(page);
  await page.goto("/");
  for (const tab of ["focus", "notes", "hist"]) {
    await page.click(`#tab-${tab}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test.describe("confettis", () => {
  const cases = [
    ["fin d'un bloc profond", deepBlock(20), "#b-end"],
    ["pause en mode léger", lightBlock(20), "#b-lp"],
    ["fin de session pendant un bloc léger", lightBlock(20), "#b-stop"],
  ];
  for (const [name, active, button] of cases)
    test(name, async ({ page }) => {
      await seed(page, { state: { active }, seen: Date.now() });
      await page.goto("/");
      await page.click(button);
      await expect(page.locator("#confetti")).toHaveCount(1);
      await expect(page.locator("#confetti")).toHaveCount(0);
    });

  test("rien si les animations sont réduites", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page, { state: { active: deepBlock(20) }, seen: Date.now() });
    await page.goto("/");
    await page.click("#b-end");
    await expect(page.locator(".phase")).toHaveText("Bloc terminé");
    await expect(page.locator("#confetti")).toHaveCount(0);
  });

  test("activés à la main, ils passent outre les animations réduites", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await seed(page, { state: { active: lightBlock(20) }, seen: Date.now() });
    await page.goto("/");
    await page.click("#set-panel summary");
    await expect(page.locator("#settings")).toContainText("réduire les animations");
    await page.click("#opt-confetti");
    await expect(page.locator("#confetti")).toHaveCount(1); // aperçu
    await expect(page.locator("#confetti")).toHaveCount(0);
    await page.reload();
    await page.click("#b-lp");
    await expect(page.locator("#confetti")).toHaveCount(1);
  });
});
