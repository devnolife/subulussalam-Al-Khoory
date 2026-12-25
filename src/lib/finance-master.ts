import { cellText, norm, parseBool, parseDate } from "./finance-import";
import type { Cell, SheetData } from "./spreadsheet";
import { witaToMs } from "./time";

/**
 * Membaca file "Master Data Keuangan" dari Maslam: sheet Kategori Pendapatan dan Kategori Biaya menjadi kategori kas
 * (beserta kode, kelompok, nama Inggris, serta pembuat dan pengubahnya), dan rekening bank donasi dari sheet Kas Bank.
 * Kolom Lembaga dan sheet tanpa fitur di aplikasi tidak diambil.
 */

export type MasterCategory = {
  kind: "in" | "out";
  name: string;
  active: boolean;
  code: string;
  /** Kolom "Master Kategori …", mis. "Iuran". */
  group: string;
  nameEn: string;
  createdBy: string;
  /** Waktu ISO; jam di file dibaca sebagai WITA. */
  createdAt: string | null;
  updatedBy: string;
  updatedAt: string | null;
};
export type MasterBank = { bankName: string; accountNo: string; accountName: string };
export type MasterSkip = { sheet: string; rows: number };
export type FinanceMaster = { categories: MasterCategory[]; bank: MasterBank | null; skipped: MasterSkip[] };

/** Baris judul kolom: baris pertama yang punya kolom "Nama" atau "No Rekening". */
function headerRow(rows: Cell[][]): number {
  return rows.findIndex((row) => row.some((cell) => ["nama", "no rekening"].includes(norm(cell))));
}

const dataRows = (rows: Cell[][], from: number) => rows.slice(from + 1).filter((row) => row.some((cell) => cellText(cell).trim()));

/** "2026-01-12 14:17", "12/01/2026 14.17", atau tanggal saja (00:00) → waktu ISO; jam dianggap WITA. */
export function masterStamp(value: Cell | undefined): string | null {
  const date = parseDate(value ?? null);
  if (!date) return null;
  const time = /\s(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?$/.exec(cellText(value).trim());
  const hhmm = time && Number(time[1]) < 24 && Number(time[2]) < 60 ? `${time[1].padStart(2, "0")}:${time[2]}` : "00:00";
  return new Date(witaToMs(date, hhmm)).toISOString();
}

/** Jenis kategori menurut nama sheet atau judul kolom kedua ("Master Kategori Pendapatan"). */
function categoryKind(sheet: SheetData, header: Cell[]): "in" | "out" | null {
  const text = `${norm(sheet.name)} ${header.map(norm).join(" ")}`;
  if (/kategori pendapatan|kategori pemasukan/.test(text)) return "in";
  if (/kategori biaya|kategori pengeluaran/.test(text)) return "out";
  return null;
}

export function parseFinanceMaster(sheets: SheetData[]): FinanceMaster {
  const categories: MasterCategory[] = [];
  const skipped: MasterSkip[] = [];
  let bank: MasterBank | null = null;
  for (const sheet of sheets) {
    const at = headerRow(sheet.rows);
    if (at < 0) continue;
    const header = sheet.rows[at];
    const col = (name: string) => header.findIndex((cell) => norm(cell) === name);
    const rows = dataRows(sheet.rows, at);
    const kind = categoryKind(sheet, header);
    const nameCol = col("nama");
    if (kind && nameCol >= 0) {
      const activeCol = col("is aktif");
      const groupCol = header.findIndex((cell) => norm(cell).startsWith("master kategori"));
      const at = (row: Cell[], index: number, max: number) => (index < 0 ? "" : cellText(row[index]).trim().slice(0, max));
      const cols = {
        code: col("kode"),
        nameEn: col("name"),
        createdBy: col("nama pembuat"),
        createdAt: col("tanggal dibuat"),
        updatedBy: col("nama pengubah"),
        updatedAt: Math.max(col("tanggal dirubah"), col("tanggal diubah")),
      };
      const seen = new Set(categories.filter((c) => c.kind === kind).map((c) => norm(c.name)));
      for (const row of rows) {
        const name = at(row, nameCol, 80);
        if (!name || seen.has(norm(name))) continue;
        seen.add(norm(name));
        categories.push({
          kind,
          name,
          active: activeCol < 0 || parseBool(row[activeCol]),
          code: at(row, cols.code, 30),
          group: at(row, groupCol, 80),
          nameEn: at(row, cols.nameEn, 80),
          createdBy: at(row, cols.createdBy, 120),
          createdAt: cols.createdAt < 0 ? null : masterStamp(row[cols.createdAt]),
          updatedBy: at(row, cols.updatedBy, 120),
          updatedAt: cols.updatedAt < 0 ? null : masterStamp(row[cols.updatedAt]),
        });
      }
      continue;
    }
    const accountCol = col("no rekening");
    if (accountCol >= 0) {
      const typeCol = col("kas bank");
      const donationCol = col("is donasi masjid");
      const banks = rows.filter((row) => typeCol < 0 || norm(row[typeCol]) === "bank");
      const pick = banks.find((row) => donationCol >= 0 && parseBool(row[donationCol])) ?? banks[0];
      const accountNo = pick ? cellText(pick[accountCol]).trim() : "";
      if (pick && /\d/.test(accountNo)) {
        bank = {
          bankName: cellText(pick[col("bank")] ?? pick[col("jenis bank")]).trim(),
          accountNo,
          accountName: cellText(pick[col("atas nama")]).trim(),
        };
      }
      continue;
    }
    skipped.push({ sheet: sheet.name, rows: rows.length });
  }
  return { categories, bank, skipped };
}
