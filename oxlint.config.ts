import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";

export default defineConfig({
  env: core.env,
  extends: [core, react],
  ignorePatterns: [...core.ignorePatterns, "web/dist", "web/components/ui"],
  plugins: ["react", "import"],
  options: { typeAware: true, typeCheck: true },
  categories: {
    correctness: "error",
    suspicious: "error",
    pedantic: "error",
  },
  rules: {
    "typescript/no-explicit-any": "error",
    "react-hooks/exhaustive-deps": "off",
    "react/set-state-in-effect": "off",
    "react/exhaustive-effect-dependencies": "off",
    "max-lines": [
      "error",
      {
        max: 200,
        skipBlankLines: true,
        skipComments: true,
      },
    ],
    "max-lines-per-function": [
      "error",
      {
        max: 30,
        skipBlankLines: true,
        skipComments: true,
        IIFEs: true,
      },
    ],
    "max-classes-per-file": ["error", 1],
    "max-depth": ["error", 3],
    "max-nested-callbacks": ["error", 3],
    "max-params": ["error", 4],
    "max-statements": ["error", 15],
    complexity: ["error", 10],
  },
});
