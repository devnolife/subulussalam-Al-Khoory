import { query } from "../db";
import { addDays, shiftHHMM, witaDateStr } from "../time";
import type { DayTimes, PrayerSource, PrayerTimes, Settings } from "../types";
import { computeOfflineTimes } from "./offline";

type MyQuranDay = PrayerTimes & { date: string };
type Location = Pick<Settings["location"], "kemenagCityId" | "lat" | "lng">;

const KEYS = ["imsak", "subuh", "terbit", "dzuhur", "ashar", "maghrib", "isya"] as const;
const HHMM = /^\d{2}:\d{2}$/;
const FAIL_RETRY_MS = 10 * 60_000;

/** Ambil jadwal sebulan dari API Kemenag (myQuran) lalu simpan ke cache DB. */
async function fetchMonth(cityId: string, year: number, month: number): Promise<MyQuranDay[]> {
  const url = `https://api.myquran.com/v2/sholat/jadwal/${cityId}/${year}/${String(month).padStart(2, "0")}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`myQuran ${res.status}`);
  const json = await res.json();
  const rows: MyQuranDay[] = (json?.data?.jadwal ?? []).filter((r: Record<string, string>) => KEYS.every((k) => HHMM.test(r[k] ?? "")));
  if (!rows.length) throw new Error("myQuran: data kosong");
  for (const r of rows) {
    const times = Object.fromEntries(KEYS.map((k) => [k, r[k]]));
    await query(
      `INSERT INTO prayer_cache (date, times) VALUES ($1, $2)
       ON CONFLICT (date) DO UPDATE SET times = EXCLUDED.times, fetched_at = now()`,
      [r.date, JSON.stringify(times)],
    );
  }
  return rows;
}

/**
 * Jadwal Muhammadiyah dari API KHGT (`/prayer?lat=&long=&date=`). API hanya melayani tanggal di bulan berjalan
 * dan tidak memberi Imsak, jadi Imsak = Subuh − 10 menit.
 */
export function parseKhgtPrayer(json: unknown): PrayerTimes | null {
  const t = (json as { times?: Record<string, string> } | null)?.times;
  if (!t) return null;
  const times = { subuh: t.subuh, terbit: t.terbit, dzuhur: t.zuhur ?? t.dzuhur, ashar: t.ashar, maghrib: t.maghrib, isya: t.isya };
  if (!Object.values(times).every((v) => typeof v === "string" && HHMM.test(v))) return null;
  return { imsak: shiftHHMM(times.subuh, -10), ...times };
}

/** `gen` dari `cacheGeneration()` saat permintaan dimulai; hasil tidak disimpan bila lokasi sudah diganti sejak itu. */
async function fetchKhgtDay(dateStr: string, lat: number, lng: number, gen: number): Promise<PrayerTimes> {
  const url = `https://khgt.muhammadiyah.or.id/prayer?lat=${lat}&long=${lng}&date=${dateStr}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store", headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`KHGT ${res.status}`);
  const times = parseKhgtPrayer(await res.json());
  if (!times) throw new Error("KHGT: format jadwal tidak dikenali");
  if (gen !== cacheGeneration()) return times;
  await query(
    `INSERT INTO prayer_cache_khgt (date, times) VALUES ($1, $2)
     ON CONFLICT (date) DO UPDATE SET times = EXCLUDED.times, fetched_at = now()`,
    [dateStr, JSON.stringify(times)],
  );
  return times;
}

const g = globalThis as typeof globalThis & {
  __prayerFetchFail?: number;
  __khgtPrayerFail?: number;
  __khgtPrefetch?: string;
  /** Naik setiap cache dihapus (lokasi diganti) agar pengambilan yang sedang berjalan berhenti menyimpan. */
  __prayerCacheGen?: number;
};

const cacheGeneration = () => g.__prayerCacheGen ?? 0;

/** Mengisi cache untuk sisa hari di bulan berjalan satu per satu, agar layar tetap punya jadwal saat internet putus. */
function prefetchKhgtMonth(today: string, lat: number, lng: number): void {
  const key = `${today.slice(0, 7)}:${lat}:${lng}`;
  if (g.__khgtPrefetch === key) return;
  g.__khgtPrefetch = key;
  const gen = cacheGeneration();
  void (async () => {
    const have = await query<{ date: string }>(
      "SELECT to_char(date, 'YYYY-MM-DD') AS date FROM prayer_cache_khgt WHERE date >= $1::date",
      [today],
    );
    const cached = new Set(have.map((r) => r.date));
    for (let d = today; d.slice(0, 7) === today.slice(0, 7); d = addDays(d, 1)) {
      if (gen !== cacheGeneration()) return;
      if (cached.has(d)) continue;
      await fetchKhgtDay(d, lat, lng, gen);
      await new Promise((r) => setTimeout(r, 500));
    }
  })().catch(() => {
    g.__khgtPrefetch = undefined;
  });
}

async function muhammadiyahTimes(dateStr: string, lat: number, lng: number): Promise<DayTimes> {
  const cached = await query<{ times: PrayerTimes }>("SELECT times FROM prayer_cache_khgt WHERE date = $1", [dateStr]);
  if (cached[0]) return { date: dateStr, times: cached[0].times, source: "muhammadiyah" };
  const today = witaDateStr(Date.now());
  const inMonth = dateStr.slice(0, 7) === today.slice(0, 7);
  if (inMonth && (!g.__khgtPrayerFail || Date.now() - g.__khgtPrayerFail > FAIL_RETRY_MS)) {
    try {
      const times = await fetchKhgtDay(dateStr, lat, lng, cacheGeneration());
      prefetchKhgtMonth(today, lat, lng);
      return { date: dateStr, times, source: "muhammadiyah" };
    } catch (e) {
      g.__khgtPrayerFail = Date.now();
      console.warn("[prayer] API KHGT gagal, memakai perhitungan offline:", (e as Error).message);
    }
  }
  return computeOfflineTimes(dateStr, lat, lng, "muhammadiyah");
}

async function kemenagTimes(dateStr: string, location: Location): Promise<DayTimes> {
  const cached = await query<{ times: PrayerTimes }>("SELECT times FROM prayer_cache WHERE date = $1", [dateStr]);
  if (cached[0]) return { date: dateStr, times: cached[0].times, source: "kemenag" };

  if (!g.__prayerFetchFail || Date.now() - g.__prayerFetchFail > FAIL_RETRY_MS) {
    try {
      const [y, m] = dateStr.split("-").map(Number);
      const rows = await fetchMonth(location.kemenagCityId, y, m);
      const hit = rows.find((r) => r.date === dateStr);
      if (hit) {
        const times = Object.fromEntries(KEYS.map((k) => [k, hit[k]])) as PrayerTimes;
        return { date: dateStr, times, source: "kemenag" };
      }
    } catch (e) {
      g.__prayerFetchFail = Date.now();
      console.warn("[prayer] API Kemenag gagal, memakai perhitungan offline:", (e as Error).message);
    }
  }
  return computeOfflineTimes(dateStr, location.lat, location.lng, "kemenag");
}

/**
 * Jadwal untuk satu tanggal sesuai sumber: cache DB → API (KHGT Muhammadiyah atau Kemenag) → perhitungan offline.
 * Kegagalan API di-throttle 10 menit agar layar tidak tertahan saat offline.
 */
export function getDayTimes(dateStr: string, location: Location, source: PrayerSource): Promise<DayTimes> {
  return source === "muhammadiyah" ? muhammadiyahTimes(dateStr, location.lat, location.lng) : kemenagTimes(dateStr, location);
}

export async function getTodayTomorrow(today: string, location: Location, source: PrayerSource) {
  const [t, tm] = await Promise.all([getDayTimes(today, location, source), getDayTimes(addDays(today, 1), location, source)]);
  return { today: t, tomorrow: tm };
}

export async function clearPrayerCache(): Promise<void> {
  g.__prayerCacheGen = cacheGeneration() + 1;
  await query("DELETE FROM prayer_cache");
  await query("DELETE FROM prayer_cache_khgt");
  g.__khgtPrefetch = undefined;
}
