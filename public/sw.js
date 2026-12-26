// Keeps the game on the device, so that it opens without internet. The saves are not in here: they live in IndexedDB.
//
// The page comes from the network when there is one, so a new version is there at the next visit. When the page has
// changed, every file that it can ask for is fetched too, and only then does it take the place of the old copy.
const CACHE = "vellixel-town";
const LIST = "/_kept";
const EXTRA = ["/manifest.webmanifest", "/app/icon-192.png", "/app/icon-512.png"];
/** Longer than this and a poor connection counts as none. */
const PATIENCE = 5000;
const FILE = /(?:_next\/)?static\/[\w\-./~]+?\.(?:js|css|woff2|svg)/g;

/** Files named in a page, a script or a style sheet. */
function named(text, from) {
  const out = [...text.matchAll(FILE)].map((m) => `/_next/${m[0].replace(/^_next\//, "")}`);
  if (from.endsWith(".css")) for (const m of text.matchAll(/url\(["']?([^"')]+)/g)) if (!m[1].startsWith("data:")) out.push(new URL(m[1], new URL(from, location.origin)).pathname);
  return out;
}

async function keep(cache, path) {
  const known = await cache.match(path);
  if (known && !EXTRA.includes(path)) return known;
  const fresh = await fetch(path);
  // A name inside a library may be no file at all.
  if (!fresh.ok) return null;
  await cache.put(path, fresh.clone());
  return fresh;
}

let busy = null;
/** Fetches everything that a page needs, then keeps the page. */
async function store(page) {
  const cache = await caches.open(CACHE);
  const text = await page.clone().text();
  const old = await cache.match("/");
  if (old && (await old.text()) === text) return;
  const seen = new Set(EXTRA);
  let next = [...EXTRA, ...named(text, "/")];
  for (const p of next) seen.add(p);
  while (next.length) {
    const found = await Promise.all(
      next.map(async (path) => {
        const file = await keep(cache, path);
        return file && /\.(js|css)$/.test(path) ? named(await file.text(), path) : [];
      }),
    );
    next = [...new Set(found.flat())].filter((p) => !seen.has(p));
    for (const p of next) seen.add(p);
  }
  await cache.put("/", page);
  // The version before stays, for a window that is still open on it.
  const last = await cache.match(LIST);
  const before = last ? (await last.json()).now : [];
  const now = [...seen];
  await cache.put(LIST, new Response(JSON.stringify({ now })));
  const wanted = new Set([...now, ...before, "/", LIST]);
  for (const r of await cache.keys()) if (!wanted.has(new URL(r.url).pathname)) await cache.delete(r);
}
const refresh = (page) => (busy ??= store(page).catch(() => {}).finally(() => (busy = null)));

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(fetch("/", { cache: "no-cache" }).then((page) => (page.ok ? store(page) : Promise.reject(new Error(String(page.status))))));
});

self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

async function open(e) {
  const cache = await caches.open(CACHE);
  const kept = () => cache.match("/");
  const network = fetch(e.request).then((page) => {
    if (page.ok && !page.redirected) e.waitUntil(refresh(page.clone()));
    return page;
  });
  e.waitUntil(network.catch(() => {}));
  const late = new Promise((r) => setTimeout(r, PATIENCE)).then(kept);
  try {
    return (await Promise.race([network, late])) ?? (await network);
  } catch (err) {
    const page = await kept();
    if (page) return page;
    throw err;
  }
}

async function file(request, path) {
  const cache = await caches.open(CACHE);
  let found = await cache.match(path);
  if (!found) {
    found = await fetch(request);
    if (found.ok) await cache.put(path, found.clone());
  }
  // Workers read their settings from the part of the address after #. A copy without an address of its own leaves that alone.
  return found.ok ? new Response(found.body, { status: found.status, headers: found.headers }) : found;
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (e.request.mode === "navigate") {
    if (url.pathname === "/") e.respondWith(open(e));
  } else if (url.pathname.startsWith("/_next/static/") || EXTRA.includes(url.pathname)) e.respondWith(file(e.request, url.pathname));
});
