"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Tags, Upload } from "lucide-react";
import { useMosqueName } from "@/components/admin/AdminUser";
import { CrudPage, type Lookups } from "@/components/admin/CrudPage";
import { ExportButton, ShareButton } from "@/components/admin/share";
import { buttonClass } from "@/components/admin/classes";
import { Medallion } from "@/components/admin/ornaments";
import { Card, Field, Select } from "@/components/admin/ui";
import { financePeriods, financeReport } from "@/lib/finance-report";
import { financeReportText } from "@/lib/share";
import { formatDateStr, rupiah, witaDateStr } from "@/lib/time";
import { ZISWAF_LABELS, type FinanceCategory, type FinanceEntry } from "@/lib/types";

const categoriesOf = (l: Lookups) => (l.finance_categories ?? []) as unknown as FinanceCategory[];
const today = () => witaDateStr(Date.now());
const categoryLabel = (c: FinanceCategory) => {
  const tag = c.ziswaf ? ZISWAF_LABELS[c.ziswaf] : "";
  return tag && !c.name.toLowerCase().includes(tag.toLowerCase()) ? `${c.name} (${tag})` : c.name;
};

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
      itemLabel={(e) => `${e.description || (e.kind === "in" ? "Pemasukan" : "Pengeluaran")} ${rupiah(e.amount)}`}
      title="Kas & Infaq"
      description="Catat pemasukan dan pengeluaran. Saldo dihitung otomatis."
      listTitle="Transaksi kas"
      addLabel="Catat transaksi"
      layout="list"
      lookups={["finance_categories"]}
      defaults={() => ({ date: today(), kind: "in", categoryId: "", amount: "", description: "", donor: "", showDonor: false })}
      fields={[
        { name: "date", label: "Tanggal", type: "date" },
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
          options: (record, lookups) => [
            { value: "", label: "Tanpa kategori" },
            ...categoriesOf(lookups)
              .filter((c) => c.kind === record.kind && (c.active || c.id === Number(record.categoryId)))
              .map((c) => ({ value: String(c.id), label: categoryLabel(c) })),
          ],
        },
        { name: "amount", label: "Nominal (Rp)", type: "number", placeholder: "500000" },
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
        const balance = items.reduce((s, r) => s + (r.kind === "in" ? r.amount : -r.amount), 0);
        const sum = (kind: "in" | "out") =>
          items.filter((r) => r.kind === kind && r.date.startsWith(month)).reduce((s, r) => s + r.amount, 0);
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
      renderItem={(r, lookups) => {
        const category = categoriesOf(lookups).find((c) => c.id === r.categoryId);
        const donor = r.kind === "in" && r.donor ? (r.showDonor ? r.donor : `${r.donor} (tampil: Hamba Allah)`) : "";
        const Icon = r.kind === "in" ? ArrowUp : ArrowDown;
        return (
          <div className="flex items-center gap-3">
            <span className={`arrow ${r.kind === "in" ? "arrow--masuk" : "arrow--keluar"}`} aria-hidden="true">
              <Icon className="size-[18px]" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.description || category?.name || (r.kind === "in" ? "Pemasukan" : "Pengeluaran")}</p>
              <p className="truncate text-[13px] text-ink-muted">{[formatDateStr(r.date), category?.name].filter(Boolean).join(" · ")}</p>
              {donor && <p className="truncate text-[13px] text-ink-soft">Donatur: {donor}</p>}
            </div>
            <p className={`shrink-0 font-display text-lg font-semibold tabular-nums ${r.kind === "in" ? "amount-in" : "amount-out"}`}>
              <span className="sr-only">{r.kind === "in" ? "Pemasukan " : "Pengeluaran "}</span>
              {r.kind === "in" ? "+" : "−"}
              {rupiah(r.amount)}
            </p>
          </div>
        );
      }}
    />
  );
}
