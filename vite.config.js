import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./", // chemins relatifs : l'appli marche sous /ultradien/ comme à la racine d'un domaine
  build: { target: "es2022" },
  plugins: [
    VitePWA({
      filename: "sw.js", // même adresse que les versions 1 à 27 : les appareils déjà installés basculent tout seuls
      injectRegister: false, // enregistré par src/services/updates.js
      manifest: false, // public/manifest.webmanifest
      workbox: {
        globPatterns: ["**/*.{html,js,css,woff2,svg,png,webmanifest}"],
        importScripts: ["sw-notifications.js"],
        navigateFallback: "index.html",
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: { include: ["tests/unit/**/*.test.js"] },
});
