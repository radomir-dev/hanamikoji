import { resolve } from "node:path";
import { defineConfig } from "vite";

const api = process.env.REVIEW_API ?? "http://127.0.0.1:8770";

export default defineConfig({
  root: resolve(import.meta.dirname, "web"),
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      "/api": { target: api, changeOrigin: true },
    },
  },
});
