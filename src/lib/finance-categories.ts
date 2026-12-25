import { ZISWAF_LABELS, type FinanceCategory } from "./types";

export type CategoryOption = { value: string; label: string; group?: string };

/** Nama kategori pemasukan yang otomatis ditandai saldo awal, mis. "Saldo Awal Masjid" dari master data keuangan. */
const OPENING_NAME = /^\s*saldo\s+awal\b/i;

/** Kategori pemasukan bernama "Saldo awal …" dianggap saldo awal bila belum ditandai lain. */
export const isOpeningName = (kind: "in" | "out", name: string) => kind === "in" && OPENING_NAME.test(name);

/**
 * Pemasukan berkategori saldo awal (mis. saldo kas saat mulai memakai aplikasi) menambah saldo tetapi bukan pemasukan
 * periode itu: tidak ikut total pemasukan, rincian kategori, maupun grafik; di laporan dijumlahkan ke saldo awal.
 */
export function openingIds(categories: readonly Pick<FinanceCategory, "id" | "kind" | "opening">[]): Set<number> {
  return new Set(categories.filter((c) => c.kind === "in" && c.opening).map((c) => c.id));
}

/** "Kotak amal Jumat (Infaq)": nama kategori dengan jenis ZISWAF bila belum tersebut di namanya. */
export function categoryLabel(c: FinanceCategory): string {
  const tag = c.ziswaf ? ZISWAF_LABELS[c.ziswaf] : "";
  return tag && !c.name.toLowerCase().includes(tag.toLowerCase()) ? `${c.name} (${tag})` : c.name;
}

const GROUPS = ["ZISWAF", "Akun master keuangan", "Lainnya"] as const;
const groupOf = (c: FinanceCategory) => (c.ziswaf ? GROUPS[0] : c.code ? GROUPS[1] : GROUPS[2]);
const KIND_LABEL = { in: "Pemasukan", out: "Pengeluaran" } as const;

/**
 * Pilihan kategori berkelompok untuk `<optgroup>`: ZISWAF, akun berkode dari master data keuangan (urut kode), lalu
 * lainnya. Label memuat kode akun ("Sewa Ruang · 49020"). Tanpa `kind` kategori kedua jenis ikut, kelompoknya diawali
 * jenisnya. Kategori nonaktif hanya ikut bila id-nya ada di `keep` (mis. kategori transaksi yang sedang diubah).
 */
export function categoryOptions(
  categories: readonly FinanceCategory[],
  { kind, keep = [] }: { kind?: "in" | "out"; keep?: readonly number[] } = {},
): CategoryOption[] {
  const kinds = kind ? [kind] : (["in", "out"] as const);
  return kinds.flatMap((k) =>
    GROUPS.flatMap((group) =>
      categories
        .filter((c) => c.kind === k && groupOf(c) === group && (c.active || keep.includes(c.id)))
        .sort((a, b) =>
          group === GROUPS[1] ? (a.code ?? "").localeCompare(b.code ?? "", undefined, { numeric: true }) : a.sort - b.sort || a.id - b.id,
        )
        .map((c) => ({
          value: String(c.id),
          label: `${categoryLabel(c)}${c.code ? ` · ${c.code}` : ""}${c.active ? "" : " (nonaktif)"}`,
          group: kind ? group : `${KIND_LABEL[k]} · ${group}`,
        })),
    ),
  );
}
