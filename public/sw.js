/*
 * Service worker layar TV (scope /display, termasuk alamat lama /display untuk TV 1). Nomor TV harus sama dengan
 * DISPLAY_IDS di src/lib/types.ts. Menyimpan halaman layar, berkas aplikasi, huruf, dan gambar agar layar
 * tetap terbuka saat server atau internet putus, termasuk setelah TV dimuat ulang, mati listrik, atau browser dibuka
 * ulang. Data layar (jadwal, konten) tidak disimpan di sini; DisplayApp menyimpan salinannya di localStorage.
 * Panel pengurus tidak dikendalikan service worker ini.
 */
const VERSION = "v1";
const PAGES = `tv-pages-${VERSION}`;
const STATIC = `tv-static-${VERSION}`;
const MEDIA = `tv-media-${VERSION}`;
const CACHES = [PAGES, STATIC, MEDIA];

const SCREEN_PAGE = /^\/display(\/[1-4])?$/;
/** Unggahan pengurus bernama unik dan tidak pernah berubah isinya. */
const UPLOAD_PATH = /^\/uploads\//;
/** Gambar bawaan aplikasi bisa diganti saat deploy dengan nama yang sama. */
const BUILT_IN_IMAGE = /^\/masjid\/|^\/demo-[\w-]+\.svg$/;
/** Halaman ditunggu sebentar saja; jaringan yang macet sama buruknya dengan putus. */
const PAGE_TIMEOUT_MS = 6000;
const MAX_STATIC = 400;
const MAX_MEDIA = 300;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("tv-") && !CACHES.includes(name)) await caches.delete(name);
      }
      await self.clients.claim();
    })(),
  );
});

const isStatic = (url) => url.pathname.startsWith("/_next/static/");
const isMedia = (url) => UPLOAD_PATH.test(url.pathname) || BUILT_IN_IMAGE.test(url.pathname);

/** Kunci cache halaman tanpa query, agar ?kunci=… tidak ikut tersimpan dan semua varian alamat cocok. */
const pageKey = (url) => new URL(url.pathname, url.origin).href;

async function trim(name, max) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - max))) await cache.delete(key);
}

async function screenPage(request) {
  const url = new URL(request.url);
  const cache = await caches.open(PAGES);
  try {
    const response = await Promise.race([
      fetch(request),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), PAGE_TIMEOUT_MS)),
    ]);
    if (response.ok) {
      await cache.put(pageKey(url), response.clone());
      return response;
    }
    // Proxy (Nginx/Caddy) membalas 502–504 selama aplikasi mati atau dimulai ulang: pakai salinan bila ada.
    if (response.status >= 500) return (await cache.match(pageKey(url))) ?? response;
    return response;
  } catch (error) {
    // Hanya halaman TV ini sendiri: halaman TV lain akan menampilkan playlist dan tema yang salah.
    const cached = await cache.match(pageKey(url));
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request, name, max) {
  const cache = await caches.open(name);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    await cache.put(request, response.clone());
    await trim(name, max);
  }
  return response;
}

/** Tampilkan salinan langsung, lalu perbarui di belakang agar gambar bawaan yang diganti ikut berubah. */
async function staleWhileRevalidate(event, name, max) {
  const cache = await caches.open(name);
  const cached = await cache.match(event.request, { ignoreVary: true });
  const update = fetch(event.request).then(async (response) => {
    if (response.ok && response.type === "basic") {
      await cache.put(event.request, response.clone());
      await trim(name, max);
    }
    return response;
  });
  if (!cached) return update;
  event.waitUntil(update.catch(() => {}));
  return cached;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    if (SCREEN_PAGE.test(url.pathname)) event.respondWith(screenPage(request));
    return;
  }
  if (isStatic(url)) event.respondWith(cacheFirst(request, STATIC, MAX_STATIC));
  else if (UPLOAD_PATH.test(url.pathname)) event.respondWith(cacheFirst(request, MEDIA, MAX_MEDIA));
  else if (BUILT_IN_IMAGE.test(url.pathname)) event.respondWith(staleWhileRevalidate(event, MEDIA, MAX_MEDIA));
});

/**
 * Layar mengirim daftar berkas yang sedang dipakai (berkas aplikasi yang termuat sebelum service worker aktif dan
 * semua gambar konten, termasuk poster yang belum tampil). Berkas yang sudah tersimpan dipindah ke urutan terbaru agar
 * tidak terbuang saat cache dipangkas.
 */
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "warm" || !Array.isArray(data.urls)) return;
  event.waitUntil(
    (async () => {
      for (const raw of data.urls.slice(0, 500)) {
        let url;
        try {
          url = new URL(raw, self.location.origin);
        } catch {
          continue;
        }
        if (url.origin !== self.location.origin) continue;
        const name = isStatic(url) ? STATIC : isMedia(url) ? MEDIA : SCREEN_PAGE.test(url.pathname) ? PAGES : null;
        if (!name) continue;
        const cache = await caches.open(name);
        const key = name === PAGES ? pageKey(url) : url.href;
        try {
          const cached = await cache.match(key, { ignoreVary: true });
          if (cached) {
            await cache.delete(key);
            await cache.put(key, cached);
          } else {
            const response = await fetch(key, { credentials: "same-origin" });
            if (response.ok) await cache.put(key, response);
          }
        } catch {
          // Gagal sekarang tidak apa-apa; layar mengirim daftar lagi setelah data berikutnya dimuat.
        }
      }
      await trim(STATIC, MAX_STATIC);
      await trim(MEDIA, MAX_MEDIA);
    })(),
  );
});
