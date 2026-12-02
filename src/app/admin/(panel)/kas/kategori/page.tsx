"use client";

import { CrudPage } from "@/components/admin/CrudPage";
import { Pill } from "@/components/admin/ui";
import { ZISWAF_KINDS, ZISWAF_LABELS, type FinanceCategory } from "@/lib/types";

export default function KategoriKasAdmin() {
  return (
    <CrudPage<FinanceCategory>
      resource="finance_categories"
      title="Kategori kas"
      description="Tandai jenis ZISWAF agar penerimaan dan penyalurannya terekap di layar. Nonaktifkan kategori yang tidak dipakai lagi; menghapusnya membuat transaksi lama menjadi tanpa kategori."
      listTitle="Daftar kategori"
      addLabel="Tambah kategori"
      defaults={() => ({ name: "", kind: "in", ziswaf: "", active: true, sort: 0 })}
      fields={[
        { name: "name", label: "Nama kategori", type: "text", placeholder: "Kotak amal Jumat" },
        {
          name: "kind",
          label: "Untuk",
          type: "select",
          options: [
            { value: "in", label: "Pemasukan" },
            { value: "out", label: "Pengeluaran" },
          ],
        },
        {
          name: "ziswaf",
          label: "Jenis ZISWAF",
          type: "select",
          options: [{ value: "", label: "Bukan ZISWAF" }, ...ZISWAF_KINDS.map((k) => ({ value: k, label: ZISWAF_LABELS[k] }))],
          help: "Pemasukan dihitung sebagai penerimaan, pengeluaran sebagai penyaluran.",
        },
        { name: "active", label: "Aktif (bisa dipilih saat mencatat)", type: "bool" },
        { name: "sort", label: "Urutan", type: "number" },
      ]}
      back={{ href: "/admin/kas", label: "Kembali ke Kas" }}
      renderItem={(c) => (
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold">
            <span className="truncate">{c.name}</span>
            {!c.active && (
              <Pill tone="past" className="shrink-0">
                Nonaktif
              </Pill>
            )}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-muted">
            <span className={c.kind === "in" ? "font-bold amount-in" : "font-bold amount-out"}>{c.kind === "in" ? "Pemasukan" : "Pengeluaran"}</span>
            {c.ziswaf && <Pill>{`${ZISWAF_LABELS[c.ziswaf]} (${c.kind === "in" ? "penerimaan" : "penyaluran"})`}</Pill>}
          </p>
        </div>
      )}
    />
  );
}
