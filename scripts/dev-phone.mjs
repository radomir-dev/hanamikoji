import { spawn } from "node:child_process";
import path from "node:path";

import { lanAddress, pickPort, printQr } from "./phone-target.mjs";

const root = path.resolve(import.meta.dirname, "..");
const port = await pickPort(5173, 5200);
const networkUrl = `http://${lanAddress()}:${port}/`;

console.log("\nHanamikoji public dev server (PWA UI, hot reload)");
console.log(`  phone:  ${networkUrl}`);
console.log(`  local:  http://127.0.0.1:${port}/`);
console.log("Scan this QR code with your phone:\n");
printQr(networkUrl);

const child = spawn("npx", ["vite", "--host", "0.0.0.0", "--port", String(port), "--strictPort", "--bypass-lock"], {
  cwd: root,
  env: { ...process.env, VITE_PUBLIC: "1", BASE_PATH: "/" },
  stdio: "inherit",
});

const shutdown = () => {
  child.kill("SIGTERM");
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
child.on("exit", (code) => process.exit(code ?? 0));
