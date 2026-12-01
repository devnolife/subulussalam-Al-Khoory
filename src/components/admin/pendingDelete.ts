"use client";

import { api } from "./api";

/**
 * Hapus yang bisa diurungkan (design-new.md §14.4). Baris langsung hilang dari daftar,
 * tetapi permintaan DELETE baru dikirim saat toast "Urungkan" hilang. Antrean ini berada
 * di tingkat modul agar tetap berlaku walau pengguna pindah halaman sebelum toast hilang.
 */
type Pending = { resource: string; id: number; item: { id: number }; index: number };

const pending = new Map<string, Pending>();
const restorers = new Set<(p: Pending) => void>();

const keyOf = (resource: string, id: number) => `${resource}:${id}`;
const urlOf = (p: Pending) => `/api/admin/${p.resource}/${p.id}`;

export const isPendingDelete = (resource: string, id: number) => pending.has(keyOf(resource, id));

export function scheduleDelete(p: Pending): string {
  const key = keyOf(p.resource, p.id);
  pending.set(key, p);
  return key;
}

/** Daftar yang sedang terbuka mengembalikan baris ke posisi semula. */
export function onDeleteRestored(fn: (p: Pending) => void): () => void {
  restorers.add(fn);
  return () => {
    restorers.delete(fn);
  };
}

export function undoDelete(key: string): void {
  const p = pending.get(key);
  if (!p) return;
  pending.delete(key);
  restorers.forEach((fn) => fn(p));
}

/** Mengirim DELETE; bila gagal, baris dikembalikan ke daftar dan error diteruskan. */
export async function commitDelete(key: string): Promise<void> {
  const p = pending.get(key);
  if (!p) return;
  pending.delete(key);
  try {
    await api(urlOf(p), { method: "DELETE" });
  } catch (e) {
    restorers.forEach((fn) => fn(p));
    throw e;
  }
}

// Halaman ditutup atau dimuat ulang sebelum toast hilang: hapus tetap dikirim.
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    for (const [key, p] of pending) {
      pending.delete(key);
      fetch(urlOf(p), { method: "DELETE", keepalive: true }).catch(() => {});
    }
  });
}
