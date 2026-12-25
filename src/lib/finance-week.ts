import { addDays, formatClock, formatDateStr, monthLabel, shortMonthLabel, witaDateStr } from "./time";

/** Transaksi kas minimal untuk buku kas per pekan. */
type Entry = { id: number; date: string; kind: "in" | "out"; amount: number };

const SHORT_DAYS = ["Ahad", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const weekday = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};

/** Senin awal pekan (Senin sampai Ahad) dari tanggal "YYYY-MM-DD". */
export function weekStart(date: string): string {
  return addDays(date, -((weekday(date) + 6) % 7));
}

const shortDay = (date: string) => `${Number(date.slice(8, 10))} ${shortMonthLabel(date)} ${date.slice(0, 4)}`;

/**
 * "7–13 Desember 2026", "30 November – 6 Desember 2026", atau "29 Desember 2025 – 4 Januari 2026".
 * `short` memakai singkatan bulan ("30 Nov – 6 Des 2026") untuk pilihan yang sempit.
 */
export function weekLabel(start: string, short = false): string {
  const end = addDays(start, 6);
  const fmt = short ? shortDay : formatDateStr;
  const day = Number(start.slice(8, 10));
  if (start.slice(0, 7) === end.slice(0, 7)) return `${day}–${fmt(end)}`;
  if (start.slice(0, 4) === end.slice(0, 4)) return `${fmt(start).replace(/ \d{4}$/, "")} – ${fmt(end)}`;
  return `${fmt(start)} – ${fmt(end)}`;
}

/** "Sen, 14 Des 2026" untuk kolom tanggal. */
export function shortDate(date: string): string {
  return `${SHORT_DAYS[weekday(date)]}, ${shortDay(date)}`;
}

/** "15 Des 2026, 05:17" (WITA) untuk kolom tanggal dibuat/diubah. */
export function shortStamp(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  return `${shortDay(witaDateStr(ms))}, ${formatClock(ms, false)}`;
}

export type FinanceWeek = { start: string; label: string; count: number; current: boolean };

/** Satuan buku kas: per pekan (Senin–Ahad), per bulan kalender, atau semua transaksi sekaligus. */
export type LedgerMode = "week" | "month" | "all";

const ALL_START = "0000-01-01";
const ALL_END = "9999-12-31";

/** Awal periode yang memuat tanggal itu: Senin, tanggal 1, atau awal "semua waktu". */
export function periodStart(mode: LedgerMode, date: string): string {
  if (mode === "week") return weekStart(date);
  if (mode === "month") return `${date.slice(0, 7)}-01`;
  return ALL_START;
}

/** Hari terakhir periode yang dimulai di `start`. */
export function periodEnd(mode: LedgerMode, start: string): string {
  if (mode === "week") return addDays(start, 6);
  if (mode === "month") {
    const [y, m] = start.split("-").map(Number);
    return `${start.slice(0, 7)}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, "0")}`;
  }
  return ALL_END;
}

export function periodLabel(mode: LedgerMode, start: string, short = false): string {
  if (mode === "week") return weekLabel(start, short);
  if (mode === "month") return monthLabel(start);
  return "Semua waktu";
}

/**
 * Periode terpilih saat tampilan diganti: periode `next` yang memuat awal periode lama. Dari "Semua transaksi" tidak ada
 * tanggal yang bisa dipakai, jadi kembali ke bawaan (null).
 */
export function switchPeriod(from: LedgerMode, next: LedgerMode, chosen: string | null): string | null {
  return chosen && from !== "all" && chosen !== ALL_START ? periodStart(next, chosen) : null;
}

/**
 * Periode yang punya transaksi ditambah periode ini (dan periode `keep`, mis. yang sedang dibuka), terbaru dulu.
 * Mode "all" hanya punya satu periode.
 */
export function financePeriods(items: readonly Entry[], today: string, keep: string | null | undefined, mode: LedgerMode): FinanceWeek[] {
  if (mode === "all") return [{ start: ALL_START, label: periodLabel(mode, ALL_START), count: items.length, current: true }];
  const current = periodStart(mode, today);
  const counts = new Map<string, number>([[current, 0]]);
  if (keep) counts.set(periodStart(mode, keep), 0);
  for (const item of items) {
    const start = periodStart(mode, item.date);
    counts.set(start, (counts.get(start) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([start, count]) => ({ start, label: periodLabel(mode, start), count, current: start === current }));
}

/** Pekan yang punya transaksi ditambah pekan ini (dan pekan `keep`, mis. yang sedang dibuka), terbaru dulu. */
export function financeWeeks(items: readonly Entry[], today: string, keep?: string | null): FinanceWeek[] {
  return financePeriods(items, today, keep, "week");
}

/** `opening`: pemasukan saldo awal; nilainya sudah ada di saldo awal periode, jadi `in` 0 dan saldo tidak berubah. */
export type LedgerRow<T> = { item: T; no: number; in: number; out: number; balance: number; opening?: boolean };
export type WeekLedger<T> = { opening: number; totalIn: number; totalOut: number; closing: number; rows: LedgerRow<T>[] };

/**
 * Buku kas satu periode `start`–`end`: saldo awal dari semua transaksi sebelum `start`, lalu transaksi periode itu urut
 * tanggal (yang dicatat lebih dulu di atas) dengan saldo berjalan. Transaksi setelah `end` tidak dihitung. Pemasukan
 * yang `isOpening` di dalam periode dijumlahkan ke saldo awal, bukan ke pemasukan, tetapi tetap tampil sebagai baris.
 */
export function rangeLedger<T extends Entry>(
  items: readonly T[],
  start: string,
  end: string,
  isOpening: (e: T) => boolean = () => false,
): WeekLedger<T> {
  const signed = (e: Entry) => (e.kind === "in" ? e.amount : -e.amount);
  const inWeek = items.filter((e) => e.date >= start && e.date <= end).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const openingIn = (e: T) => e.kind === "in" && isOpening(e);
  const opening =
    items.filter((e) => e.date < start).reduce((sum, e) => sum + signed(e), 0) +
    inWeek.filter(openingIn).reduce((sum, e) => sum + e.amount, 0);
  let balance = opening;
  let totalIn = 0;
  let totalOut = 0;
  const rows = inWeek.map((item, i): LedgerRow<T> => {
    if (openingIn(item)) return { item, no: i + 1, in: 0, out: 0, balance, opening: true };
    balance += signed(item);
    if (item.kind === "in") totalIn += item.amount;
    else totalOut += item.amount;
    return { item, no: i + 1, in: item.kind === "in" ? item.amount : 0, out: item.kind === "out" ? item.amount : 0, balance };
  });
  return { opening, totalIn, totalOut, closing: balance, rows };
}

/** Buku kas satu pekan Senin–Ahad (lihat `rangeLedger`). */
export function weekLedger<T extends Entry>(items: readonly T[], start: string): WeekLedger<T> {
  return rangeLedger(items, start, addDays(start, 6));
}
