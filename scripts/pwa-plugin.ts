import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vite";

const listFiles = (directory: string, prefix = ""): string[] => {
  const entries: string[] = [];
  for (const name of readdirSync(directory).toSorted()) {
    const full = path.join(directory, name);
    const relative = prefix === "" ? name : `${prefix}/${name}`;
    if (statSync(full).isDirectory()) {
      entries.push(...listFiles(full, relative));
    } else {
      entries.push(relative);
    }
  }
  return entries;
};

const serviceWorkerSource = (
  base: string,
  version: string,
  files: string[]
): string => `const VERSION = "hanamikoji-${version}";
const BASE = ${JSON.stringify(base)};
const FILES = ${JSON.stringify(files)};
const scopeUrl = (file) => new URL(file, self.registration.scope).href;
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(FILES.map(scopeUrl)))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
const put = async (request, response) => {
  if (response && response.ok) {
    const cache = await caches.open(VERSION);
    const key = request.url;
    await cache.put(key, response.clone());
  }
  return response;
};
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (url.pathname.startsWith(BASE + "api/")) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => put(request, response))
        .catch(async () => (await caches.match(scopeUrl("index.html"), { ignoreVary: true })) || Response.error())
    );
    return;
  }
  event.respondWith(
    caches
      .match(request, { ignoreVary: true })
      .then((cached) => cached ?? fetch(request).then((response) => put(request, response)))
  );
});
`;

export const serviceWorker = (dist: string): Plugin => {
  let base = "/";
  return {
    name: "hanamikoji-service-worker",
    apply: "build",
    configResolved(config) {
      base = config.base;
    },
    closeBundle: () => {
      const files = listFiles(dist).filter(
        (file) => file !== "sw.js" && file !== ".nojekyll" && !file.startsWith("css-art/")
      );
      const hash = createHash("sha256");
      for (const file of files) {
        hash.update(file);
        hash.update(readFileSync(path.join(dist, file)));
      }
      writeFileSync(path.join(dist, "sw.js"), serviceWorkerSource(base, hash.digest("hex").slice(0, 12), files));
    },
  };
};
