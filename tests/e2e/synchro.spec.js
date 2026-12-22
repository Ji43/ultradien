import { expect, MIN, seed, session, stored, storedSessions, test as base } from "./helpers.js";

/* Faux Supabase en mémoire, partagé par deux contextes de navigateur : le PC et la tablette */
class FakeSupabase {
  rows = new Map();
  log = [];
  delay = 0;
  async plug(context) {
    await context.route("**/auth/v1/token**", async (route) => {
      const { password } = route.request().postDataJSON();
      if (password === "faux") return route.fulfill({ status: 400, json: { error_description: "Invalid login credentials" } });
      return route.fulfill({
        json: { access_token: "jeton", refresh_token: "r", expires_in: 3600, user: { email: "test@exemple.fr" } },
      });
    });
    await context.route("**/rest/v1/ultradien_docs**", async (route) => {
      const request = route.request(),
        url = new URL(request.url());
      this.log.push(`${request.method()} ${url.searchParams.get("select")}`);
      if (request.method() === "POST") {
        const docs = request.postDataJSON();
        if (this.delay) await new Promise((r) => setTimeout(r, this.delay));
        // Postgres renvoie sa propre écriture de la date : l'appli doit retenir celle-ci
        for (const d of docs) this.rows.set(d.id, { id: d.id, body: d.body, updated_at: d.updated_at.replace("Z", "+00:00") });
        return route.fulfill({ status: 201, json: docs.map((d) => ({ id: d.id, updated_at: this.rows.get(d.id).updated_at })) });
      }
      const ids = url.searchParams
        .get("id")
        ?.match(/"([^"]+)"/g)
        ?.map((x) => x.slice(1, -1));
      const rows = [...this.rows.values()].filter((r) => !ids || ids.includes(r.id));
      return route.fulfill({ json: ids ? rows : rows.map(({ id, updated_at }) => ({ id, updated_at })) });
    });
  }
}

const test = base.extend({
  cloud: async ({}, use) => use(new FakeSupabase()), // eslint-disable-line no-empty-pattern
  device: async ({ browser, cloud }, use) => {
    const contexts = [];
    await use(async (data) => {
      const context = await browser.newContext({ viewport: { width: 1180, height: 900 } });
      contexts.push(context);
      await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
      await cloud.plug(context);
      const page = await context.newPage();
      if (data) await seed(page, data);
      await page.goto("/");
      return page;
    });
    for (const c of contexts) await c.close();
  },
});

async function signIn(page, password = "bon") {
  await page.click("#status");
  await page.fill("#sync-email", "test@exemple.fr");
  await page.fill("#sync-pass", password);
  await page.click("#sync-form button");
}
const synced = (page) => expect(page.locator("#status")).toContainText("Synchronisé à");
const sync = async (page) => {
  await page.click("#status");
  await page.click("#sync-now");
  await expect(page.locator("#sync-now")).toBeEnabled();
  await synced(page);
};

test("deux appareils se complètent, et une suppression ne ressuscite pas", async ({ device }) => {
  const pc = await device({ sessions: [session("pc1", Date.now() - 300 * MIN, 45)] });
  await signIn(pc);
  await synced(pc);

  const tablet = await device({
    state: { projects: [], tasks: [{ id: "t9", name: "Lecture du soir", projectId: null, upd: 1 }], currentTaskId: "t9" },
    sessions: [session("tab1", Date.now() - 200 * MIN, 30, { taskId: "t9" })],
  });
  await signIn(tablet);
  await synced(tablet);
  expect((await storedSessions(tablet)).map((s) => s.id).sort()).toEqual(["pc1", "tab1"]);

  await sync(pc);
  expect((await storedSessions(pc)).map((s) => s.id).sort()).toEqual(["pc1", "tab1"]);

  await pc.locator("[data-del-s=tab1]").click();
  await pc.locator("[data-del-s=tab1]").click();
  await sync(pc);
  await sync(tablet);
  await sync(pc);
  for (const page of [pc, tablet]) expect((await storedSessions(page)).map((s) => s.id)).toEqual(["pc1"]);
});

test("sans changement ailleurs, une synchro ne télécharge que les dates", async ({ device, cloud }) => {
  const pc = await device({ sessions: [session("s1", Date.now() - 300 * MIN, 45)] });
  await signIn(pc);
  await synced(pc);
  cloud.log.length = 0;
  await sync(pc);
  expect(cloud.log).toEqual(["GET id,updated_at"]);
});

test("une modification faite pendant un envoi repart au suivant", async ({ device, cloud }) => {
  const pc = await device({});
  await signIn(pc);
  await synced(pc);
  await pc.click("#tab-notes");
  await pc.fill("#notes-add-in", "première");
  await pc.keyboard.press("Enter");
  cloud.delay = 800;
  await pc.click("#status");
  const sending = pc.waitForRequest((r) => r.method() === "POST" && r.url().includes("ultradien_docs"));
  await pc.click("#sync-now");
  await sending;
  await pc.click("#tab-notes");
  await pc.fill("#notes-add-in", "pendant l'envoi");
  await pc.keyboard.press("Enter");
  await expect(pc.locator("#status")).toContainText("Modifications à envoyer");
  cloud.delay = 0;
  await sync(pc);
  expect(cloud.rows.get("notes").body.items.map((n) => n.text)).toEqual(["première", "pendant l'envoi"]);
});

test("mot de passe refusé deux fois : le formulaire reste utilisable", async ({ device }) => {
  const page = await device({});
  await signIn(page, "faux");
  await expect(page.locator("#sync-box .err")).toContainText("incorrect");
  await signIn(page, "faux");
  await expect(page.locator("#sync-form button")).toHaveText("Se connecter");
  await signIn(page, "bon");
  await synced(page);
  await page.click("#sync-out");
  await expect(page.locator("#sync-form")).toBeVisible();
  expect((await stored(page)).S).toBeTruthy();
});
