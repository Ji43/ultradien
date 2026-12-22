import js from "@eslint/js";
import importX from "eslint-plugin-import-x";
import globals from "globals";

export default [
  { ignores: ["dist/", "playwright-report/", "test-results/"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: { globals: globals.browser },
    plugins: { "import-x": importX },
    // Les dépendances vont dans un seul sens (voir docs/ARCHITECTURE.md) : aucun cycle entre modules
    rules: { "import-x/no-cycle": "error", "import-x/named": "error" },
  },
  { files: ["public/*.js", "src/**/*.worker.js"], languageOptions: { globals: globals.serviceworker } },
  { files: ["*.config.js", "tests/**/*.js"], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  { rules: { "no-empty": ["error", { allowEmptyCatch: true }], "no-unused-vars": ["error", { caughtErrors: "none" }] } },
];
