import { query } from "./db";
import { hijriParts, hijriStartShift } from "./hijri";
import { publish } from "./realtime";
import type { HijriMonthStart, KhgtCalendar } from "./types";

/**
 * Kalender Hijriah Global Tunggal (KHGT) Muhammadiyah dari https://khgt.muhammadiyah.or.id.
 * Situs tidak menyediakan API kalender, jadi awal tiap bulan dibaca dari halaman kalender per tahun Hijriah
 * (dirender server) lalu disimpan di tabel settings. Data dihisab jauh hari, jadi cukup diperbarui mingguan.
 */
export const KHGT_URL = "https://khgt.muhammadiyah.or.id";
export const KHGT_SETTING_KEY = "khgt:calendar";

const STALE_MS = 7 * 86_400_000;
const RETRY_MS = 30 * 60_000;
const FETCH_TIMEOUT_MS = 20_000;

type StoredYear = { months: HijriMonthStart[]; fetchedAt: number };
type Stored = { years: Record<string, StoredYear> };

const HIJRI_NAMES = ["muharam", "safar", "rabiulawal", "rabiulakhir", "jumadilawal", "jumadilakhir", "rajab", "syakban", "ramadan", "syawal", "zulkaidah", "zulhijah"];
const GREG_NAMES = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];
const pad = (n: number) => String(n).padStart(2, "0");
const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/**
 * Awal bulan dari halaman `kalendar-hijriah?year=…&mode=hijriah`. Tiap bulan berjudul "Ramadan 1448 H", diikuti
 * rentang Masehi ("Februari 2027 - Maret 2027") dan sel hari pertama ("8 Feb"). Bulan yang janggal (lebih dari
 * 5 hari dari perhitungan Umm al-Qura) dibuang agar perubahan tampilan situs tidak menggeser kalender layar.
 */
export function parseKhgtCalendar(html: string): HijriMonthStart[] {
  const heads = [...html.matchAll(/<h2[^>]*>\s*([A-Za-z' ]+?)\s+(\d{4})\s*H\s*<\/h2>/g)];
  const out: HijriMonthStart[] = [];
  heads.forEach((head, i) => {
    const block = html.slice(head.index, heads[i + 1]?.index ?? html.length);
    const month = HIJRI_NAMES.indexOf(letters(head[1])) + 1;
    const range = block.match(/<p[^>]*>\s*([A-Za-z]+)\s+(\d{4})\s*-/);
    const first = block.match(/data-bs-title="&lt;div&gt;&lt;strong&gt;(\d{1,2})\s/);
    const gMonth = range ? GREG_NAMES.indexOf(letters(range[1])) + 1 : 0;
    if (!month || !range || !first || !gMonth) return;
    const entry = { year: Number(head[2]), month, start: `${range[2]}-${pad(gMonth)}-${pad(Number(first[1]))}` };
    if (hijriStartShift(entry) !== null) out.push(entry);
  });
  return out;
}

async function fetchYear(year: number): Promise<HijriMonthStart[]> {
  const res = await fetch(`${KHGT_URL}/kalendar-hijriah?year=${year}&mode=hijriah`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    cache: "no-store",
    headers: { "User-Agent": "Mozilla/5.0 (masjid-display; +https://github.com/shineemad/subulussalam-Al-Khoory)" },
  });
  if (!res.ok) throw new Error(`KHGT ${res.status}`);
  const months = parseKhgtCalendar(await res.text()).filter((m) => m.year === year);
  if (months.length < 12) throw new Error(`KHGT ${year}: hanya ${months.length} bulan terbaca`);
  return months;
}

function readStored(raw: unknown): Stored {
  const years = raw && typeof raw === "object" ? (raw as Partial<Stored>).years : undefined;
  return { years: years && typeof years === "object" ? years : {} };
}

/** Data KHGT untuk layar dan panel: semua awal bulan yang tersimpan, urut tanggal. */
export function khgtFromStored(raw: unknown): KhgtCalendar {
  const years = Object.values(readStored(raw).years);
  const months = years.flatMap((y) => (Array.isArray(y.months) ? y.months : [])).sort((a, b) => a.start.localeCompare(b.start));
  return { months, updatedAt: years.length ? Math.max(...years.map((y) => y.fetchedAt || 0)) : null };
}

/** Tahun Hijriah yang dibutuhkan: tahun berjalan, sebelum, dan sesudahnya (untuk pergantian tahun). */
export function khgtYears(now: number): number[] {
  const year = hijriParts(now).year;
  return [year - 1, year, year + 1];
}

/** Tahun yang belum ada atau datanya lebih dari seminggu. */
export function khgtStaleYears(raw: unknown, now: number): number[] {
  const { years } = readStored(raw);
  return khgtYears(now).filter((y) => !years[y] || now - years[y].fetchedAt > STALE_MS);
}

const g = globalThis as typeof globalThis & { __khgtRefresh?: Promise<KhgtCalendar>; __khgtFailAt?: number };

async function runRefresh(force: boolean): Promise<KhgtCalendar> {
  const now = Date.now();
  const rows = await query<{ value: unknown }>("SELECT value FROM settings WHERE key = $1", [KHGT_SETTING_KEY]);
  const stored = readStored(rows[0]?.value);
  const wanted = khgtYears(now);
  const todo = force ? wanted : khgtStaleYears(rows[0]?.value, now);
  let failed: Error | null = null;
  let fetched = 0;
  for (const year of todo) {
    try {
      stored.years[year] = { months: await fetchYear(year), fetchedAt: Date.now() };
      fetched++;
    } catch (e) {
      failed = e as Error;
    }
  }
  for (const year of Object.keys(stored.years)) {
    if (Number(year) < wanted[0] - 1 || Number(year) > wanted[2] + 1) delete stored.years[year];
  }
  if (fetched) {
    await query("INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [
      KHGT_SETTING_KEY,
      JSON.stringify(stored),
    ]);
    publish({ type: "update", topics: ["settings"] });
  }
  if (failed) {
    g.__khgtFailAt = Date.now();
    console.warn("[khgt] gagal memperbarui kalender:", failed.message);
    if (force) throw failed;
  } else {
    g.__khgtFailAt = undefined;
  }
  return khgtFromStored(stored);
}

/**
 * Mengambil tahun yang belum ada atau kedaluwarsa, menyimpannya, lalu memberi tahu layar. Pembaruan otomatis berbagi
 * satu proses yang sedang berjalan dan menunggu 30 menit setelah gagal. `force` (tombol "Perbarui sekarang") menunggu
 * proses yang sedang berjalan, lalu mengambil ulang semua tahun dan melempar galat bila ada yang gagal.
 */
export async function refreshKhgtCalendar({ force = false } = {}): Promise<KhgtCalendar> {
  if (!force) {
    if (g.__khgtRefresh) return g.__khgtRefresh;
    if (g.__khgtFailAt && Date.now() - g.__khgtFailAt < RETRY_MS) return readKhgtCalendar();
  } else if (g.__khgtRefresh) {
    await g.__khgtRefresh.catch(() => undefined);
  }
  const run = runRefresh(force);
  g.__khgtRefresh = run;
  try {
    return await run;
  } finally {
    if (g.__khgtRefresh === run) g.__khgtRefresh = undefined;
  }
}

/** Data KHGT yang tersimpan tanpa mengambil ulang dari situs. */
export async function readKhgtCalendar(): Promise<KhgtCalendar> {
  const rows = await query<{ value: unknown }>("SELECT value FROM settings WHERE key = $1", [KHGT_SETTING_KEY]);
  return khgtFromStored(rows[0]?.value);
}
