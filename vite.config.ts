import { rmSync } from "node:fs";
import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import type { Plugin } from "vite";

import { serviceWorker } from "./scripts/pwa-plugin.ts";

const root = path.resolve(import.meta.dirname, "web");
const dist = path.resolve(root, "dist");

const dropCssArtSources = (): Plugin => ({
  name: "drop-css-art-sources",
  apply: "build",
  closeBundle: () => {
    rmSync(path.resolve(dist, "css-art"), { recursive: true, force: true });
  },
});

const api = process.env.STUDIO_API ?? "http://127.0.0.1:8791";
const base = process.env.BASE_PATH ?? "/";

export default defineConfig({
  root,
  base: base.endsWith("/") ? base : `${base}/`,
  plugins: [react(), tailwindcss(), dropCssArtSources(), serviceWorker(dist)],
  resolve: { alias: { "@": root } },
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
