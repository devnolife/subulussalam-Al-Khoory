import { CalculationMethod, Coordinates, Madhab, PrayerTimes as AdhanTimes, Rounding } from "adhan";
import { shiftHHMM, witaParts } from "../time";
import type { DayTimes, PrayerSource, PrayerTimes } from "../types";

const pad = (n: number) => String(n).padStart(2, "0");

function toHHMM(d: Date): string {
  const p = witaParts(d.getTime());
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/**
 * Parameter perkiraan per sumber jadwal.
 * Kemenag RI: Subuh 20°, Isya 18°, ihtiyat lalu dibulatkan ke atas.
 * Muhammadiyah (Majelis Tarjih): Subuh 18°, Isya 18°, ihtiyat lalu dibulatkan ke bawah; dikalibrasi terhadap API KHGT
 * untuk Makassar (selisih paling banyak 1 menit).
 */
const METHODS: Record<PrayerSource, { fajr: number; isha: number; rounding: (typeof Rounding)[keyof typeof Rounding]; adjustments: Record<string, number> }> = {
  kemenag: { fajr: 20, isha: 18, rounding: Rounding.Up, adjustments: { fajr: 3, sunrise: -4, dhuhr: 4, asr: 3, maghrib: 3, isha: 2 } },
  muhammadiyah: { fajr: 18, isha: 18, rounding: Rounding.None, adjustments: { fajr: 2, sunrise: -3, dhuhr: 2, asr: 2, maghrib: 3, isha: 2 } },
};

/**
 * Perhitungan offline bila API tidak bisa dihubungi. Hasilnya perkiraan dan perlu diverifikasi terhadap jadwal resmi.
 * Imsak 10 menit sebelum Subuh.
 */
export function computeOfflineTimes(dateStr: string, lat: number, lng: number, method: PrayerSource = "kemenag"): DayTimes {
  const [y, m, d] = dateStr.split("-").map(Number);
  const cfg = METHODS[method];
  const params = CalculationMethod.Other();
  params.fajrAngle = cfg.fajr;
  params.ishaAngle = cfg.isha;
  params.madhab = Madhab.Shafi;
  params.rounding = cfg.rounding;
  params.adjustments = { ...params.adjustments, ...cfg.adjustments };
  const t = new AdhanTimes(new Coordinates(lat, lng), new Date(y, m - 1, d), params);
  const subuh = toHHMM(t.fajr);
  const times: PrayerTimes = {
    imsak: shiftHHMM(subuh, -10),
    subuh,
    terbit: toHHMM(t.sunrise),
    dzuhur: toHHMM(t.dhuhr),
    ashar: toHHMM(t.asr),
    maghrib: toHHMM(t.maghrib),
    isya: toHHMM(t.isha),
  };
  return { date: dateStr, times, source: "offline" };
}
