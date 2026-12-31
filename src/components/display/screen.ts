import { MODULE_TYPES, type DisplayId, type DisplayState, type ModuleType } from "@/lib/types";

/** Identitas perangkat & kunci layar yang disimpan di browser TV. */

const CLIENT_KEY = "masjid-display-id";
const accessKeyStorage = (tv: DisplayId) => `masjid-display-key:tv${tv}`;

/** Id acak; tidak memakai crypto.randomUUID karena layar TV biasanya dibuka lewat http biasa. */
export const randomId = (length = 10) =>
  Array.from({ length }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");

export function isPreview(): boolean {
  return new URLSearchParams(window.location.search).has("preview");
}

/** Modul yang dipaksa tampil di pratinjau panel pengurus, mis. `?preview=1&modul=kas` di halaman Layout slide. */
export function previewModule(): ModuleType | null {
  if (!isPreview()) return null;
  const requested = new URLSearchParams(window.location.search).get("modul");
  return MODULE_TYPES.find((type) => type === requested) ?? null;
}

/** Bagian modul yang langsung ditampilkan di pratinjau, mis. `fokus=donatur` melewati rekap ZISWAF. */
export function previewFocus(): string | null {
  return isPreview() ? new URLSearchParams(window.location.search).get("fokus") : null;
}

export const JUMAT_PREVIEWS = ["khutbah", "sholat-jumat"] as const;
export type JumatPreview = (typeof JUMAT_PREVIEWS)[number];

/** Layar Jum'at yang dipaksa tampil di pratinjau halaman Khutbah Jum'at, mis. `?preview=1&fase=khutbah`. */
export function previewJumat(): JumatPreview | null {
  if (!isPreview()) return null;
  const requested = new URLSearchParams(window.location.search).get("fase");
  return JUMAT_PREVIEWS.find((p) => p === requested) ?? null;
}

/** Pratinjau dengan `modul` menampilkan modul itu terus, seperti tombol "tampilkan" di remote. */
export function withPreviewModule(state: DisplayState): DisplayState {
  const type = previewModule();
  return type ? { ...state, display: { ...state.display, override: { type, until: null } } } : state;
}

/** Id perangkat untuk menghitung layar yang terhubung. */
export function screenClientId(): string {
  let id = localStorage.getItem(CLIENT_KEY);
  if (!id) {
    id = randomId(8);
    localStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

/**
 * Kunci layar dari `?kunci=` pada alamat, lalu disimpan agar tetap terpakai bila TV dibuka
 * ulang tanpa kunci. Tanpa kunci yang benar, layar tetap jalan tetapi tidak menerima siaran kamera.
 */
export function screenKey(tv: DisplayId): string | null {
  const fromUrl = new URLSearchParams(window.location.search).get("kunci")?.trim().toLowerCase();
  try {
    if (fromUrl) localStorage.setItem(accessKeyStorage(tv), fromUrl);
    return fromUrl || localStorage.getItem(accessKeyStorage(tv));
  } catch {
    return fromUrl || null;
  }
}
