/**
 * Dukungan offline layar TV: service worker (public/sw.js) menyimpan halaman, berkas aplikasi, dan gambar; data layar
 * disimpan sendiri oleh useDisplayData di localStorage.
 */

/** Gambar konten (poster, foto pengurus, QRIS, foto masjid) yang dirujuk data layar, termasuk yang belum tampil. */
export function mediaUrls(data: unknown): string[] {
  const urls = new Set<string>();
  const walk = (value: unknown) => {
    if (typeof value === "string") {
      if (/^\/(uploads|masjid)\/[\w./-]+$/.test(value) && !value.includes("..")) urls.add(value);
    } else if (Array.isArray(value)) {
      value.forEach(walk);
    } else if (value && typeof value === "object") {
      Object.values(value).forEach(walk);
    }
  };
  walk(data);
  return [...urls];
}

/** Berkas aplikasi yang sudah termuat sebelum service worker aktif (skrip, CSS, huruf, gambar). */
function loadedAssets(): string[] {
  const own = (href: string) => {
    try {
      const url = new URL(href, location.href);
      return url.origin === location.origin ? url.pathname + url.search : null;
    } catch {
      return null;
    }
  };
  const fromTiming = performance.getEntriesByType("resource").map((e) => e.name);
  const fromDom = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>("script[src], link[href]")].map((el) =>
    "src" in el ? el.src : el.href,
  );
  return [...fromTiming, ...fromDom].map(own).filter((u): u is string => !!u && (u.startsWith("/_next/static/") || /^\/(uploads|masjid)\//.test(u)));
}

function canUseWorker(): boolean {
  return "serviceWorker" in navigator && window.isSecureContext && window.self === window.top;
}

/**
 * Daftarkan service worker layar. Hanya di build produksi: di `next dev` berkas aplikasi berubah terus, jadi
 * service worker lama dari uji produksi di alamat yang sama dilepas.
 */
export function registerScreenWorker() {
  if (!canUseWorker()) return;
  if (process.env.NODE_ENV !== "production") {
    navigator.serviceWorker.getRegistrations().then((list) => list.forEach((r) => r.unregister())).catch(() => {});
    return;
  }
  // Tanpa garis miring akhir agar alamat lama /display (TV 1) ikut tercakup.
  navigator.serviceWorker.register("/sw.js", { scope: "/display" }).catch(() => {});
}

/** Minta service worker menyimpan halaman ini, berkas yang sudah termuat, dan semua gambar di data layar. */
export function warmScreenCache(data: unknown) {
  if (!canUseWorker() || process.env.NODE_ENV !== "production") return;
  const urls = [location.pathname, ...loadedAssets(), ...mediaUrls(data)];
  navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage({ type: "warm", urls: [...new Set(urls)] }))
    .catch(() => {});
}
