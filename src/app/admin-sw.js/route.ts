const SCRIPT = `/* Akeemarket — service worker de l'administration */
const CACHE = "akeemarket-admin-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Réseau d'abord : une page d'admin ne doit jamais servir une version périmée.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  event.respondWith(fetch(request).catch(() => caches.match(request).then((c) => c || caches.match("/admin"))));
});
`;

/** Script servi depuis la racine pour que le scope /admin soit autorisé. */
export function GET() {
  return new Response(SCRIPT, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Service-Worker-Allowed": "/admin",
      "Cache-Control": "no-store",
    },
  });
}
