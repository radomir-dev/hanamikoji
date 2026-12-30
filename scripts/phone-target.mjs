import net from "node:net";
import os from "node:os";

import qrcode from "qrcode-terminal";

export const isPortFree = (port) =>
  new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.listen(port, "0.0.0.0", () => server.close(() => resolve(true)));
  });

export const pickPort = async (start = 4173, end = 4200) => {
  for (let port = start; port < end; port += 1) {
    if (await isPortFree(port)) {
      return port;
    }
  }
  throw new Error(`no free port between ${start} and ${end - 1}`);
};

export const lanAddress = () => {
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

export const printQr = (url) => {
  qrcode.generate(url, { small: true });
};
