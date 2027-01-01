/**
 * Service worker de Beer Truck Race (patrón pasaporte-birra-web).
 *
 * Estrategia:
 * - Navegaciones: network-first con fallback a offline.html (la app depende de
 *   red para PocketBase realtime; además el version checker espera HTML fresco).
 * - /assets/ (nombres hasheados por Waku): cache-first, inmutables.
 * - /version.json: SIEMPRE red sin caché (es el disparador del aviso de
 *   actualización; servirlo cacheado rompería la detección).
 * - API de PocketBase (dominio externo) y cualquier método no-GET: fuera de la
 *   caché, se pasan tal cual a la red.
 */

const CACHE_NAME = "beer-truck-race-v1";

const PRECACHE = ["/", "/offline.html", "/manifest.webmanifest", "/favicon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Dominios externos (PocketBase realtime/API): siempre red, nunca caché.
  if (url.origin !== self.location.origin) return;

  // El aviso de versión nunca se cachea: si el SW lo sirviera del caché, un
  // cliente viejo no se enteraría jamás de un deploy nuevo.
  if (url.pathname === "/version.json") {
    event.respondWith(
      fetch(request, { cache: "no-store" }).catch(
        () =>
          new Response(JSON.stringify({ version: "" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      ),
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match("/offline.html")),
    );
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      }),
    );
    return;
  }

  // Íconos, manifiesto y demás estáticos de la raíz: stale-while-revalidate.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
