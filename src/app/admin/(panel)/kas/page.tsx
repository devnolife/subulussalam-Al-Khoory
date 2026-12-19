"use client";

import { useState } from "react";
import Link from "next/link";
import { Tags, Upload } from "lucide-react";
import { useMosqueName } from "@/components/admin/AdminUser";
import { CrudPage, type Lookups } from "@/components/admin/CrudPage";
import { KasTable } from "@/components/admin/KasTable";
import { ExportButton, ShareButton } from "@/components/admin/share";
import { buttonClass } from "@/components/admin/classes";
import { Medallion } from "@/components/admin/ornaments";
import { Card, Field, Select } from "@/components/admin/ui";
import { categoryOptions, openingIds } from "@/lib/finance-categories";
import { shortDate } from "@/lib/finance-week";
import { financePeriods, financeReport } from "@/lib/finance-report";
import { financeReportText } from "@/lib/share";
import { rupiah, witaDateStr } from "@/lib/time";
import type { FinanceCategory, FinanceEntry } from "@/lib/types";

const categoriesOf = (l: Lookups) => (l.finance_categories ?? []) as unknown as FinanceCategory[];
const today = () => witaDateStr(Date.now());

/** Rekap per periode untuk grup WhatsApp jamaah (tanpa nama donatur) dan unduhan CSV rinci. */
function KasReport({ items, categories }: { items: FinanceEntry[]; categories: FinanceCategory[] }) {
  const mosque = useMosqueName();
  const [now] = useState(today);
  const [key, setKey] = useState(() => now.slice(0, 7));
  const periods = financePeriods(items, now);
  const period = periods.find((p) => p.key === key) ?? periods[0];
  const report = financeReport(items, categories, period);
  const stats = [
    { label: "Pemasukan", value: report.totalIn, tone: "amount-in" },
    { label: "Pengeluaran", value: report.totalOut, tone: "amount-out" },
    { label: "Saldo akhir", value: report.closing, tone: "" },
  ];
  return (
    <Card title="Laporan kas" note="Teks WhatsApp berisi total per kategori tanpa nama donatur. CSV berisi rincian transaksi.">
      <div className="flex flex-col gap-3.5">
        <Field label="Periode laporan">
          <Select value={period.key} onChange={(e) => setKey(e.target.value)} options={periods.map((p) => ({ value: p.key, label: p.label }))} />
        </Field>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="item px-3 py-2.5 text-center">
              <dt className="text-[13px] font-semibold text-ink-muted">{s.label}</dt>
              <dd className={`font-display text-lg font-semibold tabular-nums ${s.tone}`}>{rupiah(s.value)}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2.5 max-sm:*:flex-1">
          <ShareButton text={financeReportText(report, mosque)} emptyMessage="Belum ada transaksi" />
          <ExportButton resource="finance" from={period.from} to={period.to} />
        </div>
      </div>
    </Card>
  );
}

const KAS_LINKS = [
  { href: "/admin/kas/kategori", label: "Kategori kas & ZISWAF", icon: Tags },
  { href: "/admin/kas/impor", label: "Impor dari CSV/Excel", icon: Upload },
];

export default function KasAdmin() {
  return (
    <CrudPage<FinanceEntry>
      resource="finance"
      // Tanggal di depan agar tetap terbaca di toast hapus walau keterangan panjang dipotong.
      itemLabel={(e) =>
        `${shortDate(e.date).replace(/ \d{4}$/, "")} · ${e.description || (e.kind === "in" ? "Pemasukan" : "Pengeluaran")} ${rupiah(e.amount)}`
      }
      title="Kas & Infaq"
      description="Catat pemasukan dan pengeluaran. Saldo dihitung otomatis."
      listTitle="Transaksi kas"
      addLabel="Catat transaksi"
      emptyHelp="Catat transaksi satu per satu, atau masukkan banyak transaksi sekaligus lewat Impor dari CSV/Excel di atas."
      layout="list"
      lookups={["finance_categories"]}
      defaults={() => ({ date: today(), kind: "in", categoryId: "", amount: "", description: "", donor: "", showDonor: false })}
      formTitle={(r, isNew) => `${isNew ? "Catat" : "Ubah"} ${r.kind === "out" ? "pengeluaran" : "pemasukan"}`}
      // Transaksi berulang (listrik, insentif khatib): salinan bertanggal hari ini.
      duplicate={(e) => ({
        date: today(),
        kind: e.kind,
        categoryId: e.categoryId ?? "",
        amount: String(e.amount),
        description: e.description,
        donor: e.donor,
        showDonor: e.showDonor,
      })}
      // Mencatat banyak kuitansi berturut-turut: tanggal, jenis, dan kategori tetap; nominal dan lainnya dikosongkan.
      saveAgain={{
        label: "Simpan & catat lagi",
        focus: "amount",
        next: (saved) => ({
          date: saved.date,
          kind: saved.kind,
          categoryId: saved.categoryId ?? "",
          amount: "",
          description: "",
          donor: "",
          showDonor: false,
        }),
      }}
      fields={[
        { name: "date", label: "Tanggal", type: "date", required: true },
        {
          name: "kind",
          label: "Jenis",
          type: "select",
          options: [
            { value: "in", label: "Pemasukan" },
            { value: "out", label: "Pengeluaran" },
          ],
        },
        {
          name: "categoryId",
          label: "Kategori",
          type: "select",
          searchable: true,
          options: (record, lookups) => [
            { value: "", label: "Tanpa kategori" },
            ...categoryOptions(categoriesOf(lookups), {
              kind: record.kind === "out" ? "out" : "in",
              keep: [Number(record.categoryId)],
            }),
          ],
        },
        { name: "amount", label: "Nominal (Rp)", type: "money", placeholder: "500.000", required: true },
        { name: "description", label: "Keterangan", type: "text", placeholder: "Kotak amal Jum'at" },
        {
          name: "donor",
          label: "Nama donatur (opsional)",
          type: "text",
          placeholder: "Bapak Ahmad",
          help: "Untuk apresiasi donatur di layar TV.",
          show: (r) => r.kind === "in",
        },
        {
          name: "showDonor",
          label: "Tampilkan nama di layar (bila tidak: Hamba Allah)",
          type: "bool",
          show: (r) => r.kind === "in" && !!String(r.donor ?? "").trim(),
        },
      ]}
      prepare={(p, lookups) => {
        const out = { ...p };
        if (p.kind === "out") {
          out.donor = "";
          out.showDonor = false;
        }
        const category = categoriesOf(lookups).find((c) => c.id === Number(p.categoryId));
        if (category && category.kind !== p.kind) out.categoryId = "";
        return out;
      }}
      header={(items, lookups) => {
        const month = today().slice(0, 7);
        const openings = openingIds(categoriesOf(lookups));
        const balance = items.reduce((s, r) => s + (r.kind === "in" ? r.amount : -r.amount), 0);
        // Pemasukan saldo awal menambah saldo, tetapi bukan pemasukan bulan ini.
        const sum = (kind: "in" | "out") =>
          items
            .filter((r) => r.kind === kind && r.date.startsWith(month) && !(kind === "in" && r.categoryId !== null && openings.has(r.categoryId)))
            .reduce((s, r) => s + r.amount, 0);
        const donors = new Set(
          items
            .filter((r) => r.kind === "in" && r.date.startsWith(month) && r.donor?.trim())
            .map((r) => r.donor.trim().toLowerCase()),
        ).size;
        return (
          <>
            <nav aria-label="Kelola kas" className="flex flex-wrap gap-2.5 max-sm:*:flex-1">
              {KAS_LINKS.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={buttonClass()}>
                  <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden="true" /> {label}
                </Link>
              ))}
            </nav>
            <section className="banner" aria-label="Saldo kas">
              <Medallion word="الرصيد" />
              <div className="banner__main">
                <span className="banner__label">Saldo kas saat ini</span>
                <b className="banner__value">{rupiah(balance)}</b>
                {donors > 0 && <span className="banner__sub">{donors} donatur tercatat bulan ini</span>}
              </div>
              <div className="banner__split">
                <div>
                  <span>Masuk bulan ini</span>
                  <strong>+{rupiah(sum("in"))}</strong>
                </div>
                <div>
                  <span>Keluar bulan ini</span>
                  <strong>−{rupiah(sum("out"))}</strong>
                </div>
              </div>
            </section>
            <KasReport items={items} categories={categoriesOf(lookups)} />
          </>
        );
      }}
      renderList={(items, actions) => (
        <KasTable items={items} categories={categoriesOf(actions.lookups)} actions={actions} />
      )}
    />
  );
}
