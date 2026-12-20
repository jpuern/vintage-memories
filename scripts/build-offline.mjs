import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = "dist";
const base = process.env.VINTAGE_BASE || "/";
const { version: appVersion } = JSON.parse(
  await readFile(new URL("../package.json", import.meta.url), "utf8"),
);
if (
  !base.startsWith("/") ||
  !base.endsWith("/") ||
  base.startsWith("//") ||
  /[?#]/.test(base)
) {
  throw new Error("VINTAGE_BASE deve ser um caminho absoluto com barra final.");
}
const manifestPath = join(root, "manifest.webmanifest");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
manifest.id = base;
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
await writeFile(
  join(root, "version.json"),
  `${JSON.stringify({ version: appVersion })}\n`,
);

const viteNotices = await readFile(
  new URL("../node_modules/vite/LICENSE.md", import.meta.url),
  "utf8",
);
const viteCore = viteNotices
  .split("# Licenses of bundled dependencies")[0]
  ?.trim();
if (!viteCore?.startsWith("# Vite core license")) {
  throw new Error("Aviso de licença do Vite não localizado.");
}
await writeFile(join(root, "third-party-notices.txt"), `${viteCore}\n`);

const outsideCache = new Set(["sw.js", "_headers", "third-party-notices.txt"]);

async function filesIn(relative) {
  const paths = [];
  for (const item of await readdir(join(root, relative), {
    withFileTypes: true,
  })) {
    const name = relative ? `${relative}/${item.name}` : item.name;
    if (item.isDirectory()) paths.push(...(await filesIn(name)));
    else if (!outsideCache.has(name)) paths.push(name);
  }
  return paths.sort();
}

const assets = await filesIn("");
const hash = createHash("sha256").update(
  await readFile(new URL(import.meta.url)),
);
const essential = {};
const experimental = {};
const sizes = { essential: 0, experimental: 0 };
for (const asset of assets) {
  const bytes = await readFile(join(root, asset));
  const integrity = `sha256-${createHash("sha256").update(bytes).digest("base64")}`;
  hash.update(asset).update(integrity);
  const dev = asset.startsWith("hybrid/vintage-hybrid-fixture-v1/");
  (dev ? experimental : essential)[asset] = integrity;
  sizes[dev ? "experimental" : "essential"] += bytes.byteLength;
}
const version = hash.digest("hex").slice(0, 16);

await writeFile(
  join(root, "sw.js"),
  `
const scope = self.registration.scope;
const index = new URL("index.html", scope).href;
const prefix = "vintage-memories:" + scope + ":";
const core = prefix + ${JSON.stringify(version)};
const lab = core + ":dev";

function urlMap(assets) {
  return new Map(Object.entries(assets).map(([path, integrity]) => [
    path === "index.html" ? scope : new URL(path, scope).href, integrity,
  ]));
}
const essential = urlMap(${JSON.stringify(essential)});
const experimental = urlMap(${JSON.stringify(experimental)});

const verifiedRequest = (url, integrity) => new Request(url, {
  integrity, cache: "reload", mode: "same-origin", redirect: "error",
});
async function complete(name, assets) {
  if (!(await caches.has(name))) return false;
  const cache = await caches.open(name);
  const keys = new Set((await cache.keys()).map(request => request.url));
  return [...assets.keys()].every(url => keys.has(url));
}
async function prepare(name, assets) {
  const cache = await caches.open(name);
  const keys = new Set((await cache.keys()).map(request => request.url));
  const missing = [...assets].filter(([url]) => !keys.has(url));
  if (missing.length) {
    await cache.addAll(missing.map(([url, integrity]) => verifiedRequest(url, integrity)));
  }
  return complete(name, assets);
}

self.addEventListener("install", event => {
  event.waitUntil(prepare(core, essential).catch(async error => {
    await caches.delete(core);
    throw error;
  }));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(prefix) && name !== core && name !== lab) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  const key = event.request.mode === "navigate" && url.href === index ? scope : url.href;
  const digest = essential.get(key) ?? experimental.get(key);
  if (!digest) return;
  const name = essential.has(key) ? core : lab;
  event.respondWith((async () => {
    const cache = await caches.open(name);
    const found = await cache.match(key);
    if (found) return found;
    const response = await fetch(verifiedRequest(key, digest));
    if (!response.ok) throw new Error("Recurso indisponível");
    try { await cache.put(key, response.clone()); } catch { /* Use the verified response even under quota pressure. */ }
    return response;
  })().catch(() => new Response("Recurso indisponível. Reconecte-se e reabra o aplicativo.", {
    status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" },
  })));
});

self.addEventListener("message", event => {
  const port = event.ports[0];
  if (!port) return;
  let task;
  if (event.data === "offline-check") task = complete(core, essential);
  else if (event.data === "offline-repair") task = prepare(core, essential);
  else if (event.data === "offline-dev" && event.source?.url &&
    new URL(event.source.url).searchParams.get("dev") === "1")
    task = prepare(lab, experimental);
  if (task) event.waitUntil(task.then(result => port.postMessage(result), () => port.postMessage(false)));
});
`,
);
console.log(
  `Cache offline: ${sizes.essential} B essenciais · ${sizes.experimental} B opcionais`,
);
