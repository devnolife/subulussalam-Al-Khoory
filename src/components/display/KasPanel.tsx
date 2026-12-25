"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { DisplayState } from "@/lib/types";
import { rupiah } from "@/lib/time";
import { reportRows } from "@/lib/finance-summary";
import { Arch, FitText, Frame, Medallion, OrnamentRule } from "./ornaments";

type Finance = DisplayState["finance"];
type Kind = "masuk" | "keluar";
type FinRow = { name: string; amount: number };

/** Rupiah dengan tanda minus di depan untuk saldo defisit. */
const rp = (n: number) => (n < 0 ? `-${rupiah(-n)}` : rupiah(n));

/**
 * Saldo awal bulan laporan = saldo sekarang − pemasukan + pengeluaran bulan ini. Pemasukan berkategori saldo awal
 * tidak masuk `monthIn`, jadi ikut terhitung di sini seperti di laporan kas panel.
 */
const openingOf = (f: Finance) => f.balance - f.monthIn + f.monthOut;
const periodText = (f: Finance) => `Periode ${f.monthLabel} · Saldo awal ${rp(openingOf(f))}`;

/** Rincian bulan laporan; lihat reportRows. */
const finRows = (f: Finance, kind: Kind): FinRow[] => reportRows(f, kind === "masuk" ? "in" : "out");

/** Kolom kosong menyebut jenisnya; periode bulannya sudah tertulis di judul slide. */
const emptyText = (kind: Kind) => (kind === "masuk" ? "Belum ada pemasukan bulan ini" : "Belum ada pengeluaran bulan ini");

function FinArrow({ kind }: { kind: Kind }) {
  const Arrow = kind === "masuk" ? ArrowUp : ArrowDown;
  return (
    <span className={`fin-arrow fin-arrow--${kind}`} aria-hidden="true">
      <Arrow strokeWidth={3} />
    </span>
  );
}

function Defisit({ show }: { show: boolean }) {
  return show ? <span className="fin-defisit">Defisit</span> : null;
}

function FinTitle({ f, title = "Laporan Keuangan" }: { f: Finance; title?: string }) {
  return (
    <>
      <h2 className="slide-title">{title}</h2>
      <p className="slide-subtitle fin-subtitle">{periodText(f)}</p>
    </>
  );
}

/** Daftar lima rincian terbesar; `bar` menambah batang perbandingan tanpa total di judul. */
function FinList({ title, kind, total, rows, bar }: { title: string; kind: Kind; total?: number; rows: FinRow[]; bar?: boolean }) {
  const top = rows.slice(0, 5);
  const sum = rows.reduce((s, r) => s + Math.max(0, r.amount), 0);
  return (
    <section className={`fin-list fin-list--${kind}${bar ? " fin-list--bar" : ""}`}>
      <header className="fin-list__head">
        <FinArrow kind={kind} />
        <span className="fin-list__title">{title}</span>
        {total !== undefined && <span className="fin-list__total">{rupiah(total)}</span>}
      </header>
      {top.length ? (
        <ol className="fin-list__rows">
          {top.map((r, i) => (
            <li key={`${r.name}-${i}`} className="fin-list__row">
              <FitText className="fin-list__nama" text={r.name} max={28} min={22} />
              <span className="fin-list__amount">{rupiah(r.amount)}</span>
              {bar && (
                <span className="fin-list__rail" aria-hidden="true">
                  <span className="fin-list__fill" style={{ width: `${sum > 0 ? (Math.max(0, r.amount) / sum) * 100 : 0}%` }} />
                </span>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="fin-list__empty">{emptyText(kind)}</p>
      )}
    </section>
  );
}

function FinTile({ label, value, kind, result }: { label: string; value: string; kind?: Kind; result?: boolean }) {
  return (
    <div className={`fin-tile${result ? " is-result" : ""}`}>
      <span className="fin-tile__label">
        {kind && <FinArrow kind={kind} />}
        {label}
      </span>
      <FitText className="fin-tile__amount" text={value} max={44} min={30} />
    </div>
  );
}

const surplusLabel = (f: Finance) => (f.monthIn - f.monthOut < 0 ? "Defisit bulan ini" : "Surplus bulan ini");

/** Layout ringkasan: banner saldo, lalu kolom pemasukan dan pengeluaran. */
function KasRingkasan({ f }: { f: Finance }) {
  return (
    <>
      <FinTitle f={f} />
      <Frame width={1240} height={190} radius={26} spike={26} border={9} active className="fin-banner-frame">
        <div className="fin-banner">
          <Medallion size={132} arab="الرصيد" />
          <div className="fin-banner__main">
            <span className="fin-banner__label">
              Saldo kas saat ini
              <Defisit show={f.balance < 0} />
            </span>
            <FitText className="fin-banner__amount" text={rp(f.balance)} max={76} min={46} />
          </div>
          <div className="fin-banner__split">
            <div>
              <span>Masuk bulan ini</span>
              <strong>{rupiah(f.monthIn)}</strong>
            </div>
            <div>
              <span>Keluar bulan ini</span>
              <strong>{rupiah(f.monthOut)}</strong>
            </div>
          </div>
        </div>
      </Frame>
      <div className="fin-cols">
        <FinList title="Pemasukan" kind="masuk" total={f.monthIn} rows={finRows(f, "masuk")} />
        <FinList title="Pengeluaran" kind="keluar" total={f.monthOut} rows={finRows(f, "keluar")} />
      </div>
    </>
  );
}

/** Layout arus kas: pemasukan − pengeluaran = selisih, rincian berbatang, dan pita saldo. */
function KasArus({ f }: { f: Finance }) {
  const diff = f.monthIn - f.monthOut;
  return (
    <>
      <FinTitle f={f} title="Arus Kas Masjid" />
      <div className="fin-eq">
        <FinTile label="Pemasukan" value={rupiah(f.monthIn)} kind="masuk" />
        <span className="fin-eq__op" aria-hidden="true">
          −
        </span>
        <FinTile label="Pengeluaran" value={rupiah(f.monthOut)} kind="keluar" />
        <span className="fin-eq__op" aria-hidden="true">
          =
        </span>
        <FinTile label={diff < 0 ? "Defisit" : "Surplus"} value={rp(diff)} result />
      </div>
      <div className="fin-cols fin-cols--bar">
        <FinList title="Rincian Pemasukan" kind="masuk" rows={finRows(f, "masuk")} bar />
        <FinList title="Rincian Pengeluaran" kind="keluar" rows={finRows(f, "keluar")} bar />
      </div>
      <div className="fin-strip">
        {f.monthDonors > 0 && (
          <>
            <span>
              Donatur bulan ini <strong>{f.monthDonors} orang</strong>
            </span>
            <span className="sep-dot" aria-hidden="true" />
          </>
        )}
        <span className="fin-strip__total">
          Saldo kas saat ini <strong>{rp(f.balance)}</strong>
        </span>
      </div>
    </>
  );
}

/** Layout mihrab: tiga lengkung (pemasukan, saldo, pengeluaran) dan ringkasan bulan ini di bawahnya. */
function KasMihrab({ f }: { f: Finance }) {
  const diff = f.monthIn - f.monthOut;
  return (
    <>
      <FinTitle f={f} title="Saldo Kas Masjid" />
      <div className="fin-arches">
        <Arch width={330} height={420} className="fin-arch">
          <Medallion size={118} arab="دخل" />
          <span className="fin-arch__label">Pemasukan</span>
          <OrnamentRule />
          <FitText className="fin-arch__amount" text={rupiah(f.monthIn)} max={40} min={26} />
        </Arch>
        <Arch width={450} height={480} className="fin-arch fin-arch--total">
          <Medallion size={150} arab="الرصيد" />
          <span className="fin-arch__label">
            Saldo Kas
            <Defisit show={f.balance < 0} />
          </span>
          <OrnamentRule />
          <FitText className="fin-arch__amount" text={rp(f.balance)} max={54} min={32} />
        </Arch>
        <Arch width={330} height={420} className="fin-arch">
          <Medallion size={118} arab="نفقة" />
          <span className="fin-arch__label">Pengeluaran</span>
          <OrnamentRule />
          <FitText className="fin-arch__amount" text={rupiah(f.monthOut)} max={40} min={26} />
        </Arch>
      </div>
      <div className="fin-flow">
        <FinTile label={surplusLabel(f)} value={rp(diff)} result={diff >= 0} />
        {f.monthDonors > 0 && <FinTile label="Donatur bulan ini" value={`${f.monthDonors} orang`} />}
      </div>
    </>
  );
}

function FinBook({ title, kind, total, rows }: { title: string; kind: Kind; total: number; rows: FinRow[] }) {
  const top = rows.slice(0, 5);
  return (
    <section className="fin-book">
      <h3 className="fin-book__title">
        <FinArrow kind={kind} />
        {title}
      </h3>
      {top.length ? (
        <ol className="fin-book__rows">
          {top.map((r, i) => (
            <li key={`${r.name}-${i}`}>
              <span className="fin-book__nama">{r.name}</span>
              <span className="fin-book__leader" aria-hidden="true" />
              <span className="fin-book__amount">{rupiah(r.amount)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="fin-list__empty">{emptyText(kind)}</p>
      )}
      <div className="fin-book__sum">
        <span>Jumlah {title}</span>
        <strong>{rupiah(total)}</strong>
      </div>
    </section>
  );
}

/** Layout papan laporan: lembar buku kas dua kolom dengan pita saldo di bawah. */
function KasPapan({ f }: { f: Finance }) {
  const diff = f.monthIn - f.monthOut;
  return (
    <div className="fin-sheet">
      <header className="fin-sheet__head">
        <h2 className="fin-sheet__title">Laporan Keuangan</h2>
        <p className="fin-sheet__periode">{periodText(f)}</p>
        <OrnamentRule />
      </header>
      <div className="fin-sheet__cols">
        <FinBook title="Pemasukan" kind="masuk" total={f.monthIn} rows={finRows(f, "masuk")} />
        <FinBook title="Pengeluaran" kind="keluar" total={f.monthOut} rows={finRows(f, "keluar")} />
      </div>
      <div className="fin-sheet__band fin-sheet__band--2">
        <div>
          <span>{surplusLabel(f)}</span>
          <FitText className="fin-sheet__amount" text={rp(diff)} max={38} min={26} />
        </div>
        <div className="is-total">
          <span>
            Saldo kas saat ini
            <Defisit show={f.balance < 0} />
          </span>
          <FitText className="fin-sheet__amount" text={rp(f.balance)} max={48} min={30} />
        </div>
      </div>
    </div>
  );
}

export function KasPanel({ state }: { state: DisplayState }) {
  const f = state.finance;
  const layout = state.display.layouts.kas;
  return (
    <div className={`keuangan keuangan--${layout}`}>
      {layout === "arus" && <KasArus f={f} />}
      {layout === "mihrab" && <KasMihrab f={f} />}
      {layout === "papan" && <KasPapan f={f} />}
      {layout === "ringkasan" && <KasRingkasan f={f} />}
    </div>
  );
}
