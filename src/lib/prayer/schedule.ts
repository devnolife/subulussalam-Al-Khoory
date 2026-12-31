import { FARDH_KEYS, PRAYER_KEYS, type DayTimes, type FardhKey, type PrayerConfig, type PrayerKey } from "../types";
import { shiftHHMM, witaParts, witaToMs } from "../time";

export function applyCorrections(day: DayTimes, corrections: Partial<Record<PrayerKey, number>>): DayTimes {
  const times = { ...day.times };
  for (const k of PRAYER_KEYS) {
    const c = corrections[k] ?? 0;
    if (c) times[k] = shiftHHMM(times[k], c);
  }
  return { ...day, times };
}

/** "HH:MM" 24 jam. */
export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Jadwal yang dipakai layar: koreksi menit untuk waktu otomatis, lalu jam manual menggantikan waktu yang diisi.
 * Bila semua waktu diisi manual, sumbernya menjadi "manual".
 */
export function applyPrayerConfig(day: DayTimes, cfg: { corrections: Partial<Record<PrayerKey, number>>; manual?: PrayerConfig["manual"] }): DayTimes {
  const corrected = applyCorrections(day, cfg.corrections);
  if (!cfg.manual?.active) return corrected;
  const times = { ...corrected.times };
  let filled = 0;
  for (const k of PRAYER_KEYS) {
    const value = cfg.manual.times?.[k] ?? "";
    if (HHMM.test(value)) {
      times[k] = value;
      filled++;
    }
  }
  return { ...corrected, times, source: filled === PRAYER_KEYS.length ? "manual" : corrected.source };
}

/** Waktu yang tidak berurutan dari Imsak sampai Isya (mis. Dzuhur lebih awal dari Subuh), atau null bila urut. */
export function outOfOrder(times: Partial<Record<PrayerKey, string>>): [PrayerKey, PrayerKey] | null {
  let prev: PrayerKey | null = null;
  for (const k of PRAYER_KEYS) {
    const value = times[k];
    if (!value || !HHMM.test(value)) continue;
    if (prev && value <= times[prev]!) return [prev, k];
    prev = k;
  }
  return null;
}

export type NextPrayer = { key: PrayerKey; at: number; tomorrow: boolean };

/** Waktu berikutnya (termasuk Imsak & Terbit) setelah `now`. */
export function nextPrayer(now: number, today: DayTimes, tomorrow: DayTimes): NextPrayer {
  for (const key of PRAYER_KEYS) {
    const at = witaToMs(today.date, today.times[key]);
    if (at > now) return { key, at, tomorrow: false };
  }
  return { key: "imsak", at: witaToMs(tomorrow.date, tomorrow.times.imsak), tomorrow: true };
}

/** Awal rentang menuju waktu berikutnya; sebelum Imsak dipakai perkiraan Isya kemarin. */
export function previousPrayerAt(now: number, today: DayTimes): number {
  let last = witaToMs(today.date, today.times.isya) - 86_400_000;
  for (const key of PRAYER_KEYS) {
    const at = witaToMs(today.date, today.times[key]);
    if (at <= now) last = at;
  }
  return last;
}

/** Waktu yang sedang berlangsung (untuk highlight), atau null sebelum Subuh. */
export function currentPrayer(now: number, today: DayTimes): PrayerKey | null {
  let current: PrayerKey | null = null;
  for (const key of PRAYER_KEYS) {
    if (key === "imsak") continue;
    if (witaToMs(today.date, today.times[key]) <= now) current = key;
  }
  return current;
}

export type PrayerPhase =
  | { kind: "normal" }
  | { kind: "adzan"; prayer: FardhKey; isJumat: boolean; endsAt: number }
  | { kind: "doa"; prayer: FardhKey; startsAt: number; endsAt: number; iqamahAt: number }
  | { kind: "iqamah"; prayer: FardhKey; startsAt: number; endsAt: number }
  /** `isJumat`: khutbah atau sholat Jum'at; `khutbah`: bagian khutbah (sebelum layar sholat Jum'at). */
  | { kind: "shalat"; prayer: FardhKey; isJumat: boolean; khutbah: boolean; endsAt: number };

/** Jeda adzan ke iqamah dalam detik (menit + detik tambahan). */
export function iqamahDelaySec(cfg: Pick<PrayerConfig, "iqamahMin" | "iqamahSec">, prayer: FardhKey): number {
  return cfg.iqamahMin[prayer] * 60 + (cfg.iqamahSec?.[prayer] ?? 0);
}

function phaseFor(now: number, prayer: FardhKey, start: number, cfg: PrayerConfig, isJumat: boolean): PrayerPhase | null {
  const adzanEnd = start + cfg.adzanSec * 1000;
  if (now < start) return null;
  if (now < adzanEnd) return { kind: "adzan", prayer, isJumat, endsAt: adzanEnd };
  if (isJumat) {
    const khutbah = cfg.khutbah;
    const khutbahEnd = adzanEnd + khutbah.minutes * 60_000;
    if (now < khutbahEnd) return { kind: "shalat", prayer, isJumat, khutbah: true, endsAt: khutbahEnd };
    const end = khutbahEnd + khutbah.shalatMin * 60_000;
    return now < end ? { kind: "shalat", prayer, isJumat, khutbah: false, endsAt: end } : null;
  }
  const doaEnd = adzanEnd + Math.max(0, cfg.doaSec ?? 0) * 1000;
  const iqamahAt = Math.max(doaEnd, start + iqamahDelaySec(cfg, prayer) * 1000);
  if (now < doaEnd) return { kind: "doa", prayer, startsAt: adzanEnd, endsAt: doaEnd, iqamahAt };
  if (now < iqamahAt) return { kind: "iqamah", prayer, startsAt: doaEnd, endsAt: iqamahAt };
  const end = iqamahAt + cfg.shalatMin[prayer] * 60_000;
  return now < end ? { kind: "shalat", prayer, isJumat, khutbah: false, endsAt: end } : null;
}

/**
 * Fase layar sholat: Adzan → doa setelah adzan → hitung mundur Iqamah → layar shaf/sholat.
 * Hari Jum'at, Dzuhur diganti alur Jum'at (adzan → khutbah & sholat), tanpa layar doa.
 */
export function prayerPhase(
  now: number,
  today: DayTimes,
  cfg: PrayerConfig,
  manual?: { prayer: FardhKey | null; startedAt: number | null },
): PrayerPhase {
  if (manual?.prayer && manual.startedAt) {
    // Adzan Dzuhur manual pada hari Jum'at mengikuti alur Jum'at (khutbah lalu sholat Jum'at).
    const jumat = manual.prayer === "dzuhur" && witaParts(manual.startedAt).weekday === 5;
    const p = phaseFor(now, manual.prayer, manual.startedAt, cfg, jumat);
    if (p) return p;
  }
  const isFriday = witaParts(now).weekday === 5;
  for (const prayer of FARDH_KEYS) {
    const start = witaToMs(today.date, today.times[prayer]);
    const p = phaseFor(now, prayer, start, cfg, isFriday && prayer === "dzuhur");
    if (p) return p;
  }
  return { kind: "normal" };
}
