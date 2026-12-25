"use client";

import { useState } from "react";
import { Copy, Pencil, Search, Trash2 } from "lucide-react";
import type { ListActions } from "./CrudPage";
import { SelectBar, SelectCheck } from "./selection";
import { Button, Pill, TextInput } from "./ui";
import { shortStamp } from "@/lib/finance-week";
import { ZISWAF_LABELS, type FinanceCategory } from "@/lib/types";

const dash = <span className="is-muted">—</span>;

const KINDS = [
  { kind: "in", title: "Kategori pendapatan", empty: "Belum ada kategori pemasukan." },
  { kind: "out", title: "Kategori biaya", empty: "Belum ada kategori pengeluaran." },
] as const;

/**
 * Kategori kas dalam tabel berkolom seperti Excel Master Data Keuangan (tanpa kolom Lembaga), dipisah pendapatan dan
 * biaya. Kode dan nama di depan agar tetap terbaca di layar sempit; tombol ubah dan hapus menempel di kanan.
 */
export function CategoryTable({ items, actions }: { items: FinanceCategory[]; actions: ListActions<FinanceCategory> }) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter((c) =>
    words.every((w) => [c.name, c.code, c.nameEn, c.groupName].filter(Boolean).join(" ").toLowerCase().includes(w)),
  );
  const { selection } = actions;
  const rowActions = (c: FinanceCategory) => {
    const name = actions.label(c);
    return (
      <span className="flex gap-1.5">
        <Button variant="ghost" size="sm" icon onClick={() => actions.edit(c)} aria-label={`Ubah ${name}`} title="Ubah">
          <Pencil className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="sm" icon onClick={() => actions.duplicate(c)} aria-label={`Duplikat ${name}`} title="Duplikat">
          <Copy className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
        <Button variant="danger" size="sm" icon onClick={() => actions.remove(c)} aria-label={`Hapus ${name}`} title="Hapus">
          <Trash2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
        </Button>
      </span>
    );
  };
  return (
    <div className="flex flex-col gap-5">
      <div className="crud-tools !mb-0">
        <label className="search-box">
          <Search className="size-4" strokeWidth={1.8} aria-hidden="true" />
          <TextInput
            type="search"
            aria-label="Cari kategori"
            placeholder="Cari nama, kode, atau master kategori…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <SelectBar selection={selection} items={shown} onDelete={actions.removeMany} />
      </div>
      {words.length > 0 && (
        <p className="hint" role="status">
          {shown.length} dari {items.length} kategori cocok.
        </p>
      )}
      <p className="hint kas-table-only">Geser tabel ke samping untuk melihat semua kolom. Tombol ubah dan hapus selalu ada di kanan.</p>
      {KINDS.map(({ kind, title, empty }) => {
        const rows = shown.filter((c) => c.kind === kind);
        const emptyText = words.length ? "Tidak ada kategori yang cocok." : empty;
        return (
          <section key={kind} className="flex flex-col gap-2">
            <h3 className="section-label">
              {title} · {rows.length}
            </h3>
            <div className="table-scroll kas-table-only" role="region" aria-label={title} tabIndex={0}>
              <table className="kas-table">
                <thead>
                  <tr>
                    <th scope="col" className="is-num">
                      No
                    </th>
                    <th scope="col">Kode</th>
                    <th scope="col">Nama</th>
                    <th scope="col">Name</th>
                    <th scope="col">Master Kategori</th>
                    <th scope="col">ZISWAF</th>
                    <th scope="col">Aktif</th>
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
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="kas-table__empty">
                        {emptyText}
                      </td>
                    </tr>
                  ) : (
                    rows.map((c, i) => {
                      const name = actions.label(c);
                      return (
                        <tr key={c.id} className={selection.selected.has(c.id) ? "is-selected" : undefined}>
                          <td className="is-num">
                            {selection.selecting ? <SelectCheck selection={selection} id={c.id} label={name} /> : i + 1}
                          </td>
                          <td className="is-nowrap tabular-nums">{c.code || dash}</td>
                          <td className="is-text font-semibold">
                            {c.name}
                            {c.kind === "in" && c.opening && <small className="is-muted block font-normal">Saldo awal</small>}
                          </td>
                          <td className="is-text">{c.nameEn || dash}</td>
                          <td className="is-text">{c.groupName || dash}</td>
                          <td className="is-nowrap">{c.ziswaf ? ZISWAF_LABELS[c.ziswaf] : dash}</td>
                          <td className="is-nowrap">{c.active ? "Ya" : <Pill tone="past">Nonaktif</Pill>}</td>
                          <td className="is-nowrap">{c.createdBy || dash}</td>
                          <td className="is-nowrap">{c.createdAt ? shortStamp(c.createdAt) : dash}</td>
                          <td className="is-nowrap">{c.updatedBy || dash}</td>
                          <td className="is-nowrap">{c.updatedAt ? shortStamp(c.updatedAt) : dash}</td>
                          <td className="col-act">{rowActions(c)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <ul className="kas-cards" aria-label={title}>
              {rows.length === 0 ? (
                <li className="kas-table__empty">{emptyText}</li>
              ) : (
                rows.map((c, i) => {
                  const tags = [c.groupName && c.groupName !== c.name ? c.groupName : "", c.ziswaf ? ZISWAF_LABELS[c.ziswaf] : ""];
                  if (c.kind === "in" && c.opening) tags.push("Saldo awal");
                  const meta = tags.filter(Boolean).join(" · ");
                  return (
                    <li key={c.id} className={`kas-card${selection.selected.has(c.id) ? " is-selected" : ""}`}>
                      <SelectCheck selection={selection} id={c.id} label={actions.label(c)} />
                      <div className="kas-card__main">
                        <span className="kas-card__meta">
                          #{i + 1}
                          {c.code && <> · {c.code}</>}
                        </span>
                        <b className="kas-card__title">{c.name}</b>
                        {c.nameEn && <span className="kas-card__text">{c.nameEn}</span>}
                        {meta && <small className="is-muted">{meta}</small>}
                        {!c.active && (
                          <span>
                            <Pill tone="past">Nonaktif</Pill>
                          </span>
                        )}
                      </div>
                      <div className="kas-card__side">{rowActions(c)}</div>
                    </li>
                  );
                })
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
