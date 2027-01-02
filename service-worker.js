
"use strict";

/* =========================================================
   CAMILO ELECTRICPRO RIC
   SERVICE WORKER
   VERSION 5.2.5
   ========================================================= */

const CACHE_NAME = "camilo-electricpro-ric-v525";

const ARCHIVOS = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.json",
  "./app.js",
  "./cad.js",
  "./calculos.js",
  "./modulos.js",
  "./circuitos.js",
  "./tableros.js",
  "./materiales.js",
  "./proyectos.js",
  "./automatismos.js",
  "./motores.js",
  "./exportar.js",
  "./icon.svg"
];

/* INSTALACIÓN Y CACHÉ INICIAL */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      for (const archivo of ARCHIVOS) {
        try {
          await cache.add(archivo);
        } catch (error) {
          console.warn(
            "No se pudo guardar en caché:",
            archivo,
            error
          );
        }
      }

      await self.skipWaiting();
    })
  );
});

/* ACTIVACIÓN Y LIMPIEZA DE VERSIONES ANTERIORES */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then(async (nombres) => {
      await Promise.all(
        nombres
          .filter((nombre) =>
            nombre.startsWith("camilo-electricpro-ric-") &&
            nombre !== CACHE_NAME
          )
          .map((nombre) => caches.delete(nombre))
      );

      await self.clients.claim();
    })
  );
});

/* CONSULTAS DE RECURSOS */
self.addEventListener("fetch", (event) => {
  const solicitud = event.request;

  if (
    solicitud.method !== "GET" ||
    new URL(solicitud.url).origin !== self.location.origin
  ) {
    return;
  }

  event.respondWith(
    caches.match(solicitud).then(async (respuestaCache) => {
      if (respuestaCache) {
        return respuestaCache;
      }

      try {
        const respuestaRed = await fetch(solicitud);

        if (
          respuestaRed &&
          respuestaRed.status === 200 &&
          respuestaRed.type === "basic"
        ) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(solicitud, respuestaRed.clone());
        }

        return respuestaRed;
      } catch (error) {
        if (solicitud.mode === "navigate") {
          const pagina = await caches.match("./index.html");

          if (pagina) {
            return pagina;
          }
        }

        return new Response(
          "Recurso no disponible sin conexión.",
          {
            status: 503,
            statusText: "Sin conexión",
            headers: {
              "Content-Type": "text/plain; charset=utf-8"
            }
          }
        );
      }
    })
  );
});
