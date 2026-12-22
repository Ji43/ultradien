import { defineConfig } from "@playwright/test";

/* Les tests tournent sur l'appli construite (npm run build), service worker compris.
   CHROME=/chemin/vers/chrome utilise un navigateur déjà installé au lieu de celui de Playwright. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:4173",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    viewport: { width: 1180, height: 900 },
    serviceWorkers: "block",
    trace: "retain-on-failure",
    // Chromium complet : la version allégée (headless shell) refuse toujours les notifications
    ...(process.env.CHROME ? { launchOptions: { executablePath: process.env.CHROME } } : { channel: "chromium" }),
  },
  webServer: {
    command: "npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
