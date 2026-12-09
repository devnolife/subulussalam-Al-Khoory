import { WITA_OFFSET_MS } from "./time";
import type { HijriMonthStart, HijriSource, KhgtCalendar } from "./types";

export const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabiul Awal",
  "Rabiul Akhir",
  "Jumadil Awal",
  "Jumadil Akhir",
  "Rajab",
  "Sya'ban",
  "Ramadhan",
  "Syawal",
  "Dzulqa'dah",
  "Dzulhijjah",
];

const formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
  timeZone: "UTC",
  day: "numeric",
  month: "numeric",
  year: "numeric",
});

export type HijriDate = { day: number; month: number; year: number };

/**
 * Koreksi hari untuk seluruh kalender, awal bulan yang ditetapkan pengurus (mis. Ramadhan, Syawal, Dzulhijjah),
 * dan awal bulan dari KHGT Muhammadiyah. Penetapan pengurus didahulukan untuk bulan yang sama.
 */
export type HijriCalendar = { offset: number; months?: HijriMonthStart[]; khgt?: HijriMonthStart[] };

const DAY_MS = 86_400_000;

function dayStartUtc(ms: number): number {
  const wita = new Date(ms + WITA_OFFSET_MS);
  return Date.UTC(wita.getUTCFullYear(), wita.getUTCMonth(), wita.getUTCDate());
}

function dateStrToUtc(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function ummAlQura(dayUtc: number): HijriDate {
  const parts = formatter.formatToParts(new Date(dayUtc));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value.replace(/\D/g, ""));
  return { day: get("day"), month: get("month"), year: get("year") };
}

/** Penetapan awal bulan berlaku sehari sebelumnya (akhir bulan lalu) hingga sekitar satu tahun Hijriah. */
const LEAD_DAYS = 1;
const SPAN_DAYS = 354;
const MAX_SHIFT_DAYS = 5;
const shiftCache = new Map<string, number | null>();

/** Geseran hari agar Umm al-Qura jatuh pada 1 bulan yang ditetapkan, atau null bila terlalu jauh/tidak valid. */
export function hijriStartShift(month: HijriMonthStart): number | null {
  const start = dateStrToUtc(month.start);
  return Number.isNaN(start) ? null : shiftFor(month, start);
}

function shiftFor(month: HijriMonthStart, start: number): number | null {
  const key = `${month.year}-${month.month}-${month.start}`;
  const cached = shiftCache.get(key);
  if (cached !== undefined) return cached;
  let found: number | null = null;
  for (let k = 0; k <= MAX_SHIFT_DAYS && found === null; k++) {
    for (const shift of k ? [k, -k] : [0]) {
      const h = ummAlQura(start + shift * DAY_MS);
      if (h.day === 1 && h.month === month.month && h.year === month.year) {
        found = shift;
        break;
      }
    }
  }
  shiftCache.set(key, found);
  return found;
}

const isNextMonth = (a: HijriMonthStart, b: HijriMonthStart) =>
  a.month === 12 ? b.month === 1 && b.year === a.year + 1 : b.month === a.month + 1 && b.year === a.year;

type Start = { m: HijriMonthStart; start: number; fixed: boolean };

const utcToDateStr = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const gapDays = (a: Start, b: Start) => Math.round((b.start - a.start) / DAY_MS);

/**
 * Menyelaraskan awal bulan KHGT dengan penetapan pengurus agar setiap bulan 29 atau 30 hari. Bila penetapan pengurus
 * membuat bulan di sebelahnya 28 atau 31 hari, awal bulan KHGT di sebelahnya digeser seperlunya; geseran merambat
 * menjauhi penetapan sampai panjang bulan kembali wajar. Dua penetapan pengurus yang saling bertentangan dibiarkan.
 */
function harmonize(list: Start[]): void {
  for (let pass = 0; pass <= list.length; pass++) {
    let moved = false;
    for (let i = 0; i + 1 < list.length; i++) {
      const a = list[i];
      const b = list[i + 1];
      const gap = gapDays(a, b);
      if (!isNextMonth(a.m, b.m) || gap === 29 || gap === 30) continue;
      const target = gap > 30 ? 30 : 29;
      const fix = b.fixed && !a.fixed ? a : a.fixed && !b.fixed ? b : null;
      if (!fix) continue;
      fix.start = fix === a ? b.start - target * DAY_MS : a.start + target * DAY_MS;
      fix.m = { ...fix.m, start: utcToDateStr(fix.start) };
      fix.fixed = true;
      moved = true;
    }
    if (!moved) return;
  }
}

/**
 * Awal bulan KHGT dan pengurus digabung dan diurutkan; penetapan pengurus menggantikan KHGT untuk bulan yang sama dan
 * bulan KHGT di sekitarnya diselaraskan (lihat `harmonize`). Awal bulan yang terlalu jauh dari perhitungan (salah ketik
 * tahun/bulan) diabaikan.
 */
function monthStarts(cal: HijriCalendar): Start[] {
  const manual = cal.months ?? [];
  const taken = new Set(manual.map((m) => `${m.year}-${m.month}`));
  const list = [
    ...(cal.khgt ?? []).filter((m) => !taken.has(`${m.year}-${m.month}`)).map((m) => ({ m, fixed: false })),
    ...manual.map((m) => ({ m, fixed: true })),
  ]
    .map((x) => ({ ...x, start: dateStrToUtc(x.m.start) }))
    .filter((x) => !Number.isNaN(x.start) && shiftFor(x.m, x.start) !== null)
    .sort((a, b) => a.start - b.start);
  harmonize(list);
  return list;
}

/**
 * Tanggal pasti dari awal bulan yang diketahui: hari ke-n sejak tanggal 1. Dipakai bila awal bulan berikutnya juga
 * diketahui dan selisihnya 29 atau 30 hari (panjang bulan pasti), atau selama 29 hari pertama (setiap bulan Hijriah
 * paling sedikit 29 hari).
 */
function exactFromStarts(day: number, starts: Start[]): HijriDate | null {
  let i = -1;
  for (let k = 0; k < starts.length && starts[k].start <= day; k++) i = k;
  if (i < 0) return null;
  const { m, start } = starts[i];
  const n = Math.round((day - start) / DAY_MS) + 1;
  const next = starts[i + 1];
  const known = !!next && isNextMonth(m, next.m) && day < next.start && gapDays(starts[i], next) <= 30;
  return (known && n <= 30) || n <= 29 ? { day: n, month: m.month, year: m.year } : null;
}

/**
 * Tanggal Hijriah untuk hari WITA dari `ms`.
 * Bila awal bulan diketahui (dari KHGT Muhammadiyah atau diisi pengurus), tanggal dihitung langsung dari awal bulan
 * itu. Di luar itu, kalender Umm al-Qura digeser agar awal bulan terakhir yang diketahui menjadi hari ke-1, dan geseran
 * tersebut berlaku sampai awal bulan berikutnya (paling lama ±1 tahun). Tanpa data sama sekali, dipakai Umm al-Qura +
 * koreksi hari.
 */
export function hijriParts(ms: number, calendar: number | HijriCalendar = 0): HijriDate {
  const cal = typeof calendar === "number" ? { offset: calendar } : calendar;
  const day = dayStartUtc(ms);
  const starts = monthStarts(cal);
  const exact = exactFromStarts(day, starts);
  if (exact) return exact;
  let best: { start: number; shift: number } | null = null;
  for (const { m, start } of starts) {
    if (day < start - LEAD_DAYS * DAY_MS || day >= start + SPAN_DAYS * DAY_MS) continue;
    if (best && start <= best.start) continue;
    const shift = shiftFor(m, start);
    if (shift !== null) best = { start, shift };
  }
  return ummAlQura(day + (best ? best.shift : cal.offset) * DAY_MS);
}

export function formatHijri(ms: number, calendar: number | HijriCalendar = 0): string {
  const h = hijriParts(ms, calendar);
  return `${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year} H`;
}

export function hijriCalendar(settings: {
  hijriOffset: number;
  hijriMonths?: HijriMonthStart[];
  hijriSource?: HijriSource;
  khgt?: KhgtCalendar;
}): HijriCalendar {
  return {
    offset: settings.hijriOffset,
    months: settings.hijriMonths ?? [],
    khgt: settings.hijriSource === "ummalqura" ? [] : (settings.khgt?.months ?? []),
  };
}
