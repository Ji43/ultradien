import { expect, lightBlock, MIN, seed, session, stored, test } from "./helpers.js";

const DAY = 24 * 60 * MIN;

test.describe("accueil", () => {
  for (const [days, title] of [
    [1, "Tu en étais là"],
    [3, "Tu en étais là"],
    [4, "Bon retour"],
    [30, "Bon retour"],
  ])
    test(`dernier bloc il y a ${days} j : « ${title} »`, async ({ page }) => {
      await seed(page, {
        sessions: [session("s1", Date.now() - days * DAY, 45)],
        state: { currentTaskId: "t2" },
        welcomed: false,
      });
      await page.goto("/");
      await expect(page.locator("#welcome-h")).toHaveText(title);
      await expect(page.locator("#welcome")).toContainText("Leçon de grammaire");
      await page.click("#w-later");
      await page.reload();
      await expect(page.locator("#controls")).toBeVisible();
      await expect(page.locator("#welcome")).toBeHidden();
    });

  test("« Reprendre » choisit la tâche et lance le bloc", async ({ page }) => {
    await seed(page, { sessions: [session("s1", Date.now() - DAY, 45)], state: { currentTaskId: "t2" }, welcomed: false });
    await page.goto("/");
    await page.click("#w-go");
    expect((await stored(page)).S.active.taskId).toBe("t1");
  });
});

test("la grille ouvre la page du jour, au clavier aussi", async ({ page }) => {
  await page.clock.setSystemTime(new Date("2026-06-17T15:00:00"));
  const at = (d) => +new Date(d);
  await seed(page, {
    sessions: [
      session("a", at("2026-06-17T08:00:00"), 45),
      session("b", at("2026-06-17T10:00:00"), 25),
      session("c", at("2026-06-16T10:00:00"), 60),
    ],
    notes: [{ id: "n1", text: "Penser au rapport", at: at("2026-06-17T10:05:00"), upd: 1 }],
  });
  await page.goto("/");
  await page.click("#tab-hist");
  await expect(page.locator("#year-grid .yc.on")).toHaveCount(2);
  await expect(page.locator("#daypage .stamp")).toHaveCount(2);
  await expect(page.locator("#daypage")).toContainText("Penser au rapport");
  await page.locator("#year-grid [tabindex='0']").focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#daypage")).toContainText("mardi 16 juin");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#daypage")).toContainText("16 mai");
  await expect(page.locator("#year-grid [tabindex='0']")).toHaveCount(1);
});

test("« Terminer la session » clôt en un clic et montre la page du jour", async ({ page }) => {
  await seed(page, { state: { active: lightBlock(12) }, seen: Date.now() });
  await page.goto("/");
  await page.click("#b-stop");
  await expect(page.locator("#today-page .stamp.press")).toHaveCount(1);
  await page.click("#dp-open");
  await expect(page.locator("#year-grid")).toBeVisible();
});

test("exporter puis importer ailleurs rend les mêmes données, sans doublon", async ({ page, browser }) => {
  await seed(page, { sessions: [session("s1", Date.now() - DAY, 45)] });
  await page.goto("/");
  await page.click("#status");
  const download = page.waitForEvent("download");
  await page.click("#export");
  const file = await (await download).path();

  const other = await (await browser.newContext()).newPage();
  await other.goto("/");
  await other.click("#status");
  for (const added of ["1 bloc ajouté", "0 bloc ajouté"]) {
    await other.setInputFiles("#import-file", file);
    await expect(other.locator("#toast")).toContainText(added);
  }
  await other.click("#tab-focus");
  await expect(other.locator("#groups")).toContainText("Leçon de grammaire");
});
