import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  printWidth: 120,
  ignorePatterns: [...ultracite.ignorePatterns, "**/*.css", "web/dist", "web/components/ui", "package-lock.json"],
});
