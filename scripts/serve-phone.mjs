import { spawnSync } from "node:child_process";
import net from "node:net";
import os from "node:os";
import path from "node:path";

process.env.VITE_PUBLIC = "1";
process.env.BASE_PATH = "/";

const root = path.resolve(import.meta.dirname, "..");

const isPortFree = (port) =>
  new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.listen(port, "0.0.0.0", () => server.close(() => resolve(true)));
  });

const pickPort = async () => {
  for (let port = 4173; port < 4200; port += 1) {
    if (await isPortFree(port)) {
      return port;
    }
  }
  throw new Error("no free port between 4173 and 4199");
};

const lanAddress = () => {
  const candidates = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) {
        candidates.push(entry.address);
      }
    }
  }
  const privateMatch = (address) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/u.test(address);
  return candidates.find(privateMatch) ?? candidates[0] ?? "127.0.0.1";
};

const printQr = (url) => {
  const result = spawnSync("qrencode", ["-t", "ansiutf8", url], { stdio: "inherit" });
  if (result.error || result.status !== 0) {
    console.log("qrencode is not available; open the URL above on your phone.");
  }
};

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
console.log("\nNote: offline PWA install/service worker requires HTTPS or localhost; over LAN HTTP the game works but offline install is unavailable.");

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
