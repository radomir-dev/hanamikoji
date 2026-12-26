import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  printWidth: 120,
  sortTailwindcss: { stylesheet: "./web/tailwind.css", functions: ["cn", "cva"] },
  ignorePatterns: [...ultracite.ignorePatterns, "**/*.css", "web/dist", "web/components/ui", "package-lock.json"],
});
