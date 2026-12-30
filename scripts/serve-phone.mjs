import { spawnSync } from "node:child_process";
import path from "node:path";

import { lanAddress, pickPort, printQr } from "./phone-target.mjs";

process.env.VITE_PUBLIC = "1";
process.env.BASE_PATH = "/";

const root = path.resolve(import.meta.dirname, "..");

const build = spawnSync("npm", ["run", "build"], {
  cwd: root,
  env: { ...process.env, VITE_PUBLIC: "1", BASE_PATH: "/" },
  stdio: "inherit",
});
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const port = await pickPort();
const { preview } = await import("vite");
const server = await preview({
  root: path.join(root, "web"),
  preview: { host: "0.0.0.0", port, strictPort: true },
});

const networkUrl = `http://${lanAddress()}:${port}/`;
const localUrl = `http://127.0.0.1:${port}/`;
console.log(`\nHanamikoji local network server`);
console.log(`  phone:  ${networkUrl}`);
console.log(`  local:  ${localUrl}`);
console.log("Scan this QR code with your phone:\n");
printQr(networkUrl);
console.log(
  "\nNote: offline PWA install/service worker requires HTTPS or localhost; over LAN HTTP the game works but offline install is unavailable."
);

const shutdown = async () => {
  await server.close();
  process.exit(0);
};
process.on("SIGINT", () => {
  void shutdown();
});
process.on("SIGTERM", () => {
  void shutdown();
});
