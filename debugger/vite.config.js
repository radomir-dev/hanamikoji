import { resolve } from "node:path";
import { defineConfig } from "vite";

const api = process.env.DEBUGGER_API ?? "http://127.0.0.1:8765";

export default defineConfig({
  root: resolve(import.meta.dirname, "web"),
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: api, changeOrigin: true },
    },
  },
});
