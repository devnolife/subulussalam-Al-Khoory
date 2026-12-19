"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Pencil, Search, Trash2, X } from "lucide-react";
import type { ListActions } from "./CrudPage";
import { SelectBar, SelectCheck } from "./selection";
import { Button, Select, TextInput } from "./ui";
import { categoryLabel, categoryOptions, openingIds } from "@/lib/finance-categories";
import {
  financePeriods,
  periodEnd,
  periodLabel,
  periodStart,
  rangeLedger,
  shortDate,
  shortStamp,
  switchPeriod,
  type LedgerMode,
} from "@/lib/finance-week";
import { rupiah, witaDateStr } from "@/lib/time";
import type { FinanceCategory, FinanceEntry } from "@/lib/types";

const signed = (n: number) => (n < 0 ? `−${rupiah(-n)}` : rupiah(n));
/** Jumlah pemasukan/pengeluaran bertanda; nol tanpa tanda agar tidak terbaca "−Rp 0". */
const plus = (n: number) => (n ? `+${rupiah(n)}` : rupiah(0));
const minus = (n: number) => (n ? `−${rupiah(n)}` : rupiah(0));
const dash = <span className="is-muted">—</span>;

const MODES: { value: LedgerMode; label: string }[] = [
  { value: "week", label: "Per pekan" },
  { value: "month", label: "Per bulan" },
  { value: "all", label: "Semua transaksi" },
];
const UNIT = { week: "pekan", month: "bulan", all: "" } as const;
const UNIT_TITLE = { week: "Pekan", month: "Bulan", all: "" } as const;

type Filter = { q: string; kind: "" | "in" | "out"; category: string };
const NO_FILTER: Filter = { q: "", kind: "", category: "" };

/** Transaksi yang paling akhir dicatat atau diubah, untuk menampilkan periodenya setelah disimpan. */
function lastTouched(items: FinanceEntry[]): { at: string; item: FinanceEntry | null } {
  let latest: { at: string; item: FinanceEntry | null } = { at: "", item: null };
  for (const item of items) {
    for (const at of [item.createdAt, item.updatedAt]) {
      if (at && at > latest.at) latest = { at, item };
    }
  }
  return latest;
}

/**
 * Buku kas per pekan (Senin–Ahad), per bulan, atau semua transaksi, dengan kolom seperti master data keuangan: nomor,
 * kode akun kategori, data transaksi, saldo berjalan, serta nama dan waktu pembuat dan pengubah. Periode bisa dipilih
 * dari daftar atau digeser dengan tombol panah; baris bisa disaring dengan kata kunci, jenis, dan kategori.
 */
export function KasTable({
  items,
  categories,
  actions,
}: {
  items: FinanceEntry[];
  categories: FinanceCategory[];
  actions: ListActions<FinanceEntry>;
}) {
  const [today] = useState(() => witaDateStr(Date.now()));
  const [mode, setMode] = useState<LedgerMode>("week");
  const [chosen, setChosen] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const touched = lastTouched(items);
  const [seen, setSeen] = useState(touched.at);
  if (touched.at > seen) {
    setSeen(touched.at);
    if (touched.item) setChosen(periodStart(mode, touched.item.date));
  }

  // Periode yang sedang dibuka tetap ada di daftar walau transaksinya habis dihapus, agar tampilan tidak melompat.
  const periods = financePeriods(items, today, chosen, mode);
  const find = (start: string | null) => (start ? periods.findIndex((w) => w.start === start) : -1);
  // Bawaan: periode ini bila ada transaksi, selain itu periode terakhir yang punya transaksi.
  const fallback = (periods.find((w) => w.current && w.count > 0) ?? periods.find((w) => w.count > 0) ?? periods[0]).start;
  const index = find(chosen) >= 0 ? find(chosen) : Math.max(0, find(fallback));
  const period = periods[index];
  const older = periods[index + 1];
  const newer = periods[index - 1];
  const openings = openingIds(categories);
  const ledger = rangeLedger(items, period.start, periodEnd(mode, period.start), (e) => e.categoryId !== null && openings.has(e.categoryId));
  const categoryOf = new Map(categories.map((c) => [c.id, c]));
  const unit = UNIT[mode];
  const { selecting } = actions.selection;
  const periodName = mode === "all" ? "semua waktu" : `${unit} ${period.label}`;

  const changeMode = (next: LedgerMode) => {
    setMode(next);
    setChosen(switchPeriod(mode, next, chosen));
  };

  const filtered = !!(filter.q.trim() || filter.kind || filter.category);
  const words = filter.q.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (item: FinanceEntry) => {
    if (filter.kind && item.kind !== filter.kind) return false;
    if (filter.category === "none" ? item.categoryId : filter.category && String(item.categoryId) !== filter.category) return false;
    if (!words.length) return true;
    const category = item.categoryId ? categoryOf.get(item.categoryId) : undefined;
    const text = [item.description, item.donor, category && categoryLabel(category), category?.code, item.createdBy, item.updatedBy]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    // Nominal bisa dicari dengan atau tanpa titik ribuan: "150.000" dan "150000".
    return words.every((w) => text.includes(w) || (/^[\d.]+$/.test(w) && String(item.amount).includes(w.replace(/\./g, ""))));
  };
  const rows = filtered ? ledger.rows.filter((r) => matches(r.item)) : ledger.rows;
  const shownIn = rows.reduce((s, r) => s + r.in, 0);
  const shownOut = rows.reduce((s, r) => s + r.out, 0);

  const usedCategories = [...new Set(items.map((i) => i.categoryId).filter((id): id is number => id !== null))];
  const filterCategories = [
    { value: "", label: "Semua kategori" },
    { value: "none", label: "Tanpa kategori" },
    ...categoryOptions(categories, { kind: filter.kind || undefined, keep: usedCategories }),
  ];

  const stats = [
    {
      label: mode === "all" ? "Saldo awal" : `Saldo awal ${unit}`,
      value: signed(ledger.opening),
      tone: ledger.opening < 0 ? "amount-out" : "",
    },
    { label: filtered ? "Pemasukan (hasil filter)" : "Pemasukan", value: plus(shownIn), tone: shownIn ? "amount-in" : "" },
    { label: filtered ? "Pengeluaran (hasil filter)" : "Pengeluaran", value: minus(shownOut), tone: shownOut ? "amount-out" : "" },
    {
      label: mode === "all" ? "Saldo akhir" : `Saldo akhir ${unit}`,
      value: signed(ledger.closing),
      tone: ledger.closing < 0 ? "amount-out" : "",
    },
  ];

  const categoryCell = (item: FinanceEntry) => {
    const category = item.categoryId ? categoryOf.get(item.categoryId) : undefined;
    return category ? categoryLabel(category) : <span className="is-muted">Tanpa kategori</span>;
  };
  const rowActions = (item: FinanceEntry) => {
    const name = actions.label(item);
    return (
      <span className="flex gap-1.5">
        <Button variant="ghost" size="sm" icon onClick={() => actions.edit(item)} aria-label={`Ubah ${name}`} title="Ubah">
          <Pencil className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="sm" icon onClick={() => actions.duplicate(item)} aria-label={`Duplikat ${name}`} title="Duplikat">
          <Copy className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
        <Button variant="danger" size="sm" icon onClick={() => actions.remove(item)} aria-label={`Hapus ${name}`} title="Hapus">
          <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
      </span>
    );
  };
  const emptyText = filtered
    ? "Tidak ada transaksi yang cocok dengan filter pada periode ini."
    : mode === "all"
      ? "Belum ada transaksi."
      : `Tidak ada transaksi pada ${unit} ini.`;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="kas-toolbar">
        <Select
          aria-label="Tampilan buku kas"
          className="kas-mode"
          value={mode}
          onChange={(e) => changeMode(e.target.value as LedgerMode)}
          options={MODES}
        />
        {mode !== "all" && (
          <div className="kas-week">
            <Button
              variant="ghost"
              size="sm"
              icon
              disabled={!older}
              onClick={() => older && setChosen(older.start)}
              aria-label={`${UNIT_TITLE[mode]} sebelumnya`}
              title={`${UNIT_TITLE[mode]} sebelumnya`}
            >
              <ChevronLeft className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </Button>
            <Select
              aria-label={`Pilih ${unit}`}
              value={period.start}
              onChange={(e) => setChosen(e.target.value)}
              options={periods.map((w) => ({
                value: w.start,
                label: `${periodLabel(mode, w.start, true)}${w.current ? ` (${unit} ini)` : ""} · ${w.count} transaksi`,
              }))}
            />
            <Button
              variant="ghost"
              size="sm"
              icon
              disabled={!newer}
              onClick={() => newer && setChosen(newer.start)}
              aria-label={`${UNIT_TITLE[mode]} berikutnya`}
              title={`${UNIT_TITLE[mode]} berikutnya`}
            >
              <ChevronRight className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      <div className="kas-filter" role="search" aria-label="Saring transaksi">
        <label className="kas-filter__search search-box">
          <Search className="size-4" strokeWidth={1.8} aria-hidden="true" />
          <TextInput
            type="search"
            aria-label="Cari transaksi"
            placeholder="Cari keterangan, donatur, kode, nominal…"
            value={filter.q}
            onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))}
          />
        </label>
        <Select
          aria-label="Saring jenis"
          value={filter.kind}
          onChange={(e) => {
            const kind = e.target.value as Filter["kind"];
            // Kategori jenis lain tidak mungkin cocok, jadi pilihan kategorinya dilepas.
            setFilter((f) => {
              const category = categories.find((c) => String(c.id) === f.category);
              return { ...f, kind, category: kind && category && category.kind !== kind ? "" : f.category };
            });
          }}
          options={[
            { value: "", label: "Semua jenis" },
            { value: "in", label: "Pemasukan" },
            { value: "out", label: "Pengeluaran" },
          ]}
        />
        <Select
          aria-label="Saring kategori"
          value={filter.category}
          onChange={(e) => setFilter((f) => ({ ...f, category: e.target.value }))}
          options={filterCategories}
        />
        {filtered && (
          <Button variant="ghost" size="sm" onClick={() => setFilter(NO_FILTER)}>
            <X className="size-4" strokeWidth={1.8} aria-hidden="true" /> Hapus filter
          </Button>
        )}
      </div>
      <p className="hint" role="status">
        {filtered
          ? `Menampilkan ${rows.length} dari ${ledger.rows.length} transaksi pada ${periodName}.`
          : `${ledger.rows.length} transaksi pada ${periodName}.`}
        {filtered && mode !== "all" && " Pilih “Semua transaksi” untuk mencari di semua periode."}
      </p>
      <SelectBar selection={actions.selection} items={rows.map((r) => r.item)} onDelete={actions.removeMany} />

      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="item px-3 py-2.5">
            <dt className="text-[13px] font-semibold text-ink-muted">{s.label}</dt>
            <dd className={`font-display text-lg font-semibold tabular-nums ${s.tone}`}>{s.value}</dd>
          </div>
        ))}
      </dl>

      <p className="hint kas-table-only">Geser tabel ke samping untuk melihat semua kolom. Tombol ubah dan hapus selalu ada di kanan.</p>
      <div className="table-scroll kas-table-only" role="region" aria-label={`Transaksi kas ${periodName}`} tabIndex={0}>
        <table className="kas-table">
          <thead>
            <tr>
              <th scope="col" className="is-num">
                No
              </th>
              <th scope="col">Kode</th>
              <th scope="col">Tanggal</th>
              <th scope="col">Kategori</th>
              <th scope="col">Keterangan</th>
              <th scope="col">Donatur</th>
              <th scope="col" className="is-num">
                Pemasukan
              </th>
              <th scope="col" className="is-num">
                Pengeluaran
              </th>
              <th scope="col" className="is-num">
                Saldo
              </th>
              <th scope="col">Nama Pembuat</th>
              <th scope="col">Tanggal Dibuat</th>
              <th scope="col">Nama Pengubah</th>
              <th scope="col">Tanggal Diubah</th>
              <th scope="col" className="col-act">
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {mode !== "all" && (
              <tr className="is-opening">
                <td />
                <td />
                <td className="is-nowrap">{shortDate(period.start)}</td>
                <td colSpan={5}>Saldo awal {unit}</td>
                <td className={`is-num ${ledger.opening < 0 ? "amount-out" : ""}`}>{signed(ledger.opening)}</td>
                <td colSpan={4} />
                <td className="col-act" />
              </tr>
            )}
            {rows.length === 0 ? (
              <tr>
                <td colSpan={14} className="kas-table__empty">
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map(({ item, no, in: masuk, out: keluar, balance, opening }) => {
                const category = item.categoryId ? categoryOf.get(item.categoryId) : undefined;
                return (
                  <tr key={item.id} className={actions.selection.selected.has(item.id) ? "is-selected" : undefined}>
                    <td className="is-num">
                      {selecting ? <SelectCheck selection={actions.selection} id={item.id} label={actions.label(item)} /> : no}
                    </td>
                    <td className="is-nowrap tabular-nums">{category?.code || dash}</td>
                    <td className="is-nowrap">{shortDate(item.date)}</td>
                    <td className="is-text">{categoryCell(item)}</td>
                    <td className="is-text">{item.description || dash}</td>
                    <td className="is-text">
                      {item.kind === "in" && item.donor ? (
                        <>
                          {item.donor}
                          {!item.showDonor && <small className="is-muted block">tampil: Hamba Allah</small>}
                        </>
                      ) : (
                        dash
                      )}
                    </td>
                    <td className="is-num amount-in">
                      {opening ? (
                        <>
                          <span className="is-muted">{rupiah(item.amount)}</span>
                          <small className="is-muted block">masuk saldo awal</small>
                        </>
                      ) : masuk ? (
                        plus(masuk)
                      ) : (
                        ""
                      )}
                    </td>
                    <td className="is-num amount-out">{keluar ? minus(keluar) : ""}</td>
                    <td className={`is-num ${balance < 0 ? "amount-out" : ""}`}>{signed(balance)}</td>
                    <td className="is-nowrap">
                      {item.createdBy || dash}
                      {item.externalRef && <small className="is-muted block">impor CSV/Excel</small>}
                    </td>
                    <td className="is-nowrap">{item.createdAt ? shortStamp(item.createdAt) : dash}</td>
                    <td className="is-nowrap">{item.updatedBy || dash}</td>
                    <td className="is-nowrap">{item.updatedAt ? shortStamp(item.updatedAt) : dash}</td>
                    <td className="col-act">{rowActions(item)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={6}>
                {filtered ? "Jumlah hasil filter" : mode === "all" ? "Jumlah semua transaksi" : `Jumlah ${unit} ini`}
              </th>
              <td className={`is-num ${shownIn ? "amount-in" : ""}`}>{plus(shownIn)}</td>
              <td className={`is-num ${shownOut ? "amount-out" : ""}`}>{minus(shownOut)}</td>
              <td className={`is-num ${ledger.closing < 0 ? "amount-out" : ""}`}>{filtered ? "" : signed(ledger.closing)}</td>
              <td colSpan={4} />
              <td className="col-act" />
            </tr>
          </tfoot>
        </table>
      </div>

      <ul className="kas-cards" aria-label={`Transaksi kas ${periodName}`}>
        {rows.length === 0 ? (
          <li className="kas-table__empty">{emptyText}</li>
        ) : (
          rows.map(({ item, no, in: masuk, out: keluar, balance, opening }) => {
            const category = item.categoryId ? categoryOf.get(item.categoryId) : undefined;
            const extra = [item.description, item.kind === "in" && item.donor ? item.donor : ""].filter(Boolean).join(" · ");
            return (
              <li key={item.id} className={`kas-card${actions.selection.selected.has(item.id) ? " is-selected" : ""}`}>
                <SelectCheck selection={actions.selection} id={item.id} label={actions.label(item)} />
                <div className="kas-card__main">
                  <span className="kas-card__meta">
                    #{no} · {shortDate(item.date)}
                    {category?.code && <> · {category.code}</>}
                  </span>
                  <b className="kas-card__title">{categoryCell(item)}</b>
                  {extra && <span className="kas-card__text">{extra}</span>}
                  {item.kind === "in" && item.donor && !item.showDonor && <small className="is-muted">tampil: Hamba Allah</small>}
                  <small className="is-muted">
                    Dicatat {item.createdBy || "—"}
                    {item.createdAt && <>, {shortStamp(item.createdAt)}</>}
                    {item.externalRef && " (impor)"}
                    {item.updatedBy && (
                      <>
                        {" "}
                        · diubah {item.updatedBy}
                        {item.updatedAt && <>, {shortStamp(item.updatedAt)}</>}
                      </>
                    )}
                  </small>
                </div>
                <div className="kas-card__side">
                  {opening ? (
                    <strong className="is-muted">{rupiah(item.amount)}</strong>
                  ) : (
                    <strong className={masuk ? "amount-in" : "amount-out"}>{masuk ? plus(masuk) : minus(keluar)}</strong>
                  )}
                  <span className={`kas-card__balance ${balance < 0 ? "amount-out" : ""}`}>
                    {opening ? "Masuk saldo awal" : `Saldo ${signed(balance)}`}
                  </span>
                  {rowActions(item)}
                </div>
              </li>
            );
          })
        )}
      </ul>
    </div>
  );
}
