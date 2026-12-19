"use client";

import { useState } from "react";
import { CategoryTable } from "@/components/admin/CategoryTable";
import { CrudPage } from "@/components/admin/CrudPage";
import { MasterImport } from "@/components/admin/MasterImport";
import { ZISWAF_KINDS, ZISWAF_LABELS, type FinanceCategory } from "@/lib/types";

export default function KategoriKasAdmin() {
  // Naik setelah impor master data agar daftar kategori dimuat ulang.
  const [version, setVersion] = useState(0);
  return (
    <CrudPage<FinanceCategory>
      key={version}
      resource="finance_categories"
      title="Kategori kas"
      description="Tandai jenis ZISWAF agar penerimaan dan penyalurannya terekap di layar. Nonaktifkan kategori yang tidak dipakai lagi; menghapusnya membuat transaksi lama menjadi tanpa kategori."
      listTitle="Daftar kategori"
      addLabel="Tambah kategori"
      emptyHelp="Impor dari file Master Data Keuangan di kartu atas, atau tambah kategori satu per satu."
      defaults={() => ({ name: "", kind: "in", groupName: "", code: "", nameEn: "", ziswaf: "", active: true, opening: false, sort: 0 })}
      // Kode akun unik per kategori, jadi salinan tidak membawa kode; nama diberi penanda agar mudah dibedakan.
      duplicate={(c) => ({
        name: `${c.name} (salinan)`,
        kind: c.kind,
        groupName: c.groupName ?? "",
        code: "",
        nameEn: c.nameEn ?? "",
        ziswaf: c.ziswaf ?? "",
        active: c.active,
        opening: !!c.opening,
        sort: c.sort,
      })}
      fields={[
        { name: "name", label: "Nama kategori", type: "text", required: true, placeholder: "Kotak amal Jumat" },
        {
          name: "kind",
          label: "Untuk",
          type: "select",
          options: [
            { value: "in", label: "Pemasukan" },
            { value: "out", label: "Pengeluaran" },
          ],
        },
        { name: "groupName", label: "Master kategori", type: "text", placeholder: "Iuran", help: "Kelompok kategori, seperti kolom Master Kategori di Excel." },
        { name: "code", label: "Kode", type: "text", placeholder: "4901012" },
        { name: "nameEn", label: "Nama (Inggris)", type: "text", placeholder: "Friday charity box" },
        {
          name: "ziswaf",
          label: "Jenis ZISWAF",
          type: "select",
          options: [{ value: "", label: "Bukan ZISWAF" }, ...ZISWAF_KINDS.map((k) => ({ value: k, label: ZISWAF_LABELS[k] }))],
          help: "Pemasukan dihitung sebagai penerimaan, pengeluaran sebagai penyaluran.",
        },
        { name: "active", label: "Aktif (bisa dipilih saat mencatat)", type: "bool" },
        {
          name: "opening",
          label: "Kategori saldo awal",
          type: "bool",
          help: "Untuk mencatat saldo kas saat mulai memakai aplikasi. Menambah saldo, tetapi tidak dihitung sebagai pemasukan di laporan, beranda, dan layar TV.",
          show: (r) => r.kind === "in",
        },
        { name: "sort", label: "Urutan", type: "number" },
      ]}
      prepare={(p) => (p.kind === "in" ? p : { ...p, opening: false })}
      back={{ href: "/admin/kas", label: "Kembali ke Kas" }}
      header={(items) => <MasterImport categories={items} onImported={() => setVersion((v) => v + 1)} />}
      renderList={(items, actions) => <CategoryTable items={items} actions={actions} />}
    />
  );
}
