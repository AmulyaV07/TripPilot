// Applies JavaScript, React, Hooks, and import lint rules.
import eslint from "@eslint/js";
import globals from "globals";
import importPlugin from "eslint-plugin-import";
import react from "eslint-plugin-react";
import hooks from "eslint-plugin-react-hooks";

export default [
  {
    ignores: ["**/.next/**", "**/dist/**", "**/node_modules/**", "coverage/**"],
  },
  eslint.configs.recommended,
  {
    files: ["**/*.{js,jsx,mjs}", "*.config.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node, ...globals.es2021 },
    },
    plugins: { react, "react-hooks": hooks, import: importPlugin },
    settings: {
      react: { version: "18.3" },
      "import/resolver": {
        node: { extensions: [".js", ".jsx", ".mjs", ".json"] },
      },
    },
    rules: {
      ...react.configs.recommended.rules,
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "import/no-unresolved": [
        "error",
        {
          ignore: [
            "^@trippilot/shared/",
            "^vite$",
            "^@vitejs/plugin-react$",
            "^vitest/config$",
          ],
        },
      ],
      "import/no-duplicates": "error",
      "import/no-self-import": "error",
      "import/no-useless-path-segments": "error",
    },
  },
];
