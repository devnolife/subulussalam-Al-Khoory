import { WITA_OFFSET_MS } from "./time";

/** Koreksi jam paling jauh 12 jam ke depan atau ke belakang. */
export const CLOCK_MAX_SEC = 12 * 60 * 60;
const DAY_SEC = 24 * 60 * 60;

/** Koreksi jam masjid: detik yang ditambahkan ke jam server (0 = mengikuti jam server). */
export type ClockSetting = { offsetSec: number };

/** Waktu masjid (ms) = jam server + koreksi dari Pengaturan › Jam layar TV. */
export function clockNow(clock: ClockSetting | undefined, real: number = Date.now()): number {
  return real + (clock?.offsetSec ?? 0) * 1000;
}

/**
 * Koreksi (detik) agar jam masjid menunjukkan `hhmmss` ("JJ:MM" atau "JJ:MM:DD", WITA) pada saat `real`. Dipilih selisih
 * terdekat, jadi 00:01 saat jam server 23:59 menjadi +2 menit, bukan −23 jam 58 menit.
 */
export function offsetForTime(hhmmss: string, real: number): number | null {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(hhmmss.trim());
  if (!m) return null;
  const [h, min, s] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
  if (h > 23 || min > 59 || s > 59) return null;
  const target = h * 3600 + min * 60 + s;
  const current = Math.floor((real + WITA_OFFSET_MS) / 1000) % DAY_SEC;
  let diff = target - current;
  if (diff > DAY_SEC / 2) diff -= DAY_SEC;
  if (diff < -DAY_SEC / 2) diff += DAY_SEC;
  return diff;
}

/** "+2 menit 5 detik", "−1 jam 30 menit", atau "tanpa koreksi". */
export function formatOffset(offsetSec: number): string {
  if (!offsetSec) return "tanpa koreksi";
  const abs = Math.abs(offsetSec);
  const parts = [
    [Math.floor(abs / 3600), "jam"],
    [Math.floor((abs % 3600) / 60), "menit"],
    [abs % 60, "detik"],
  ]
    .filter(([n]) => n)
    .map(([n, unit]) => `${n} ${unit}`);
  return `${offsetSec > 0 ? "+" : "−"}${parts.join(" ")}`;
}
