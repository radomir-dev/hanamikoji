import { rmSync } from "node:fs";
import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import type { Plugin } from "vite";

const dropCssArtSources = (): Plugin => ({
  name: "drop-css-art-sources",
  apply: "build",
  closeBundle: () => {
    rmSync(path.resolve(import.meta.dirname, "web/dist/css-art"), { recursive: true, force: true });
  },
});

const api = process.env.STUDIO_API ?? "http://127.0.0.1:8791";

export default defineConfig({
  root: path.resolve(import.meta.dirname, "web"),
  plugins: [react(), tailwindcss(), dropCssArtSources()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "web") } },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: api, changeOrigin: true },
    },
  },
});
