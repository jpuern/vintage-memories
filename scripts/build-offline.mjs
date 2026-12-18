import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = "dist";
async function filesIn(relative) {
  const paths = [];
  for (const item of await readdir(join(root, relative), {
    withFileTypes: true,
  })) {
    const name = relative ? `${relative}/${item.name}` : item.name;
    if (item.isDirectory()) paths.push(...(await filesIn(name)));
    else if (name !== "sw.js") paths.push(name);
  }
  return paths.sort();
}

const assets = await filesIn("");
const hash = createHash("sha256");
for (const asset of assets)
  hash.update(asset).update(await readFile(join(root, asset)));
const version = hash.digest("hex").slice(0, 16);

await writeFile(
  join(root, "sw.js"),
  `
const scope = self.registration.scope;
const shell = new URL("index.html", scope).href;
const prefix = "vintage-memories:" + scope + ":";
const cacheName = prefix + ${JSON.stringify(version)};
const resources = new Set(${JSON.stringify(assets)}.map(path => new URL(path, scope).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      await cache.addAll([...resources].map(url => new Request(url, { cache: "reload" })));
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  const key = event.request.mode === "navigate" && (url.href === scope || url.href === shell)
    ? shell : url.href;
  if (!resources.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return (await cache.match(key)) ?? fetch(event.request);
  })());
});

self.addEventListener("message", event => {
  const port = event.ports[0];
  if (event.data !== "offline-check" || !port) return;
  event.waitUntil((async () => {
    if (!(await caches.has(cacheName))) {
      port.postMessage(false);
      return;
    }
    const cache = await caches.open(cacheName);
    const keys = new Set((await cache.keys()).map(request => request.url));
    port.postMessage([...resources].every(url => keys.has(url)));
  })().catch(() => port.postMessage(false)));
});
`,
);
