"use client";

import { useState } from "react";
import { ZISWAF_LABELS, type DisplayState, type ZiswafKind } from "@/lib/types";
import { DONOR_PAGE_SIZE, balancedPages, type SlideLayouts } from "@/lib/layouts";
import { rupiah } from "@/lib/time";
import { Arch, FitText, Frame, Medallion, OrnamentRule, SlideTitle } from "./ornaments";
import { usePager } from "./ui";
import { previewFocus } from "./screen";

const ZISWAF_ARABIC: Record<ZiswafKind, string> = { zakat: "زكاة", infaq: "إنفاق", sedekah: "صدقة", wakaf: "وقف" };
const THANKS = "Jazakumullahu khairan, semoga Allah membalas dengan kebaikan yang berlipat";
const DOA = "جَزَاكُمُ اللهُ خَيْرًا";
/** Paling banyak dua halaman donatur per putaran agar modul tidak terlalu lama. */
const MAX_DONOR_PAGES = 2;

type Finance = DisplayState["finance"];
type Donor = Finance["donors"][number];
type DonorLayout = SlideLayouts["donatur"];
type ZiswafLayout = SlideLayouts["ziswaf"];
type ZiswafItem = { kind: ZiswafKind; label: string; amount: number };

const hasZiswaf = (f: Finance) => f.ziswaf.some((z) => z.yearIn || z.yearOut);

/** Donatur terbaru dibagi per halaman sesuai layout, mis. 8 per halaman untuk daftar dan 4 untuk mihrab. */
function donorPages(state: DisplayState): Donor[][] {
  const size = DONOR_PAGE_SIZE[state.display.layouts.donatur];
  return balancedPages(state.finance.donors.slice(0, size * MAX_DONOR_PAGES), size);
}

/** Rekap ZISWAF (bila ada) lalu halaman donatur. */
export function donaturPages(state: DisplayState, skipZiswaf = false): number {
  return Math.max(1, (hasZiswaf(state.finance) && !skipZiswaf ? 1 : 0) + donorPages(state).length);
}

const pct = (n: number) => (n > 0 && n < 1 ? "<1%" : `${Math.round(n)}%`);

function ZiswafMihrab({ items }: { items: ZiswafItem[] }) {
  return (
    <div className="ziswaf__row">
      {items.map((z) => (
        <Arch key={z.kind} width={326} height={540} className="ziswaf__card">
          <Medallion size={168} arab={ZISWAF_ARABIC[z.kind]} />
          <div className="ziswaf__label">
            <span className="clamp-2">{z.label}</span>
          </div>
          <OrnamentRule />
          <FitText className="ziswaf__amount" text={rupiah(z.amount)} max={44} min={28} />
        </Arch>
      ))}
    </div>
  );
}

function ZiswafRingkasan({ items, total, spent, share }: { items: ZiswafItem[]; total: number; spent: number; share: (n: number) => number }) {
  return (
    <div className="zis-sum">
      <Frame width={1180} height={200} radius={26} spike={26} border={9} active>
        <div className="zis-sum__total">
          <Medallion size={150} arab="المجموع" />
          <div className="zis-sum__total-text">
            <span className="zis-sum__total-label">Total Dana ZISWAF</span>
            <FitText className="zis-sum__total-amount" text={rupiah(total)} max={80} min={48} />
            {spent > 0 && <span className="zis-sum__total-note">Telah disalurkan {rupiah(spent)}</span>}
          </div>
        </div>
      </Frame>
      <div className="zis-sum__grid">
        {items.map((z) => {
          const p = share(z.amount);
          return (
            <Frame key={z.kind} width={578} height={168} radius={20} spike={18} border={5} className="zis-tile">
              <div className="zis-tile__body">
                <Medallion size={112} arab={ZISWAF_ARABIC[z.kind]} />
                <div className="zis-tile__text">
                  <div className="zis-tile__head">
                    <span className="zis-tile__label">{z.label}</span>
                    <span className="zis-pct">{pct(p)}</span>
                  </div>
                  <FitText className="zis-tile__amount" text={rupiah(z.amount)} max={46} min={30} />
                  <span className="zis-tile__rail" aria-hidden="true">
                    <span className="zis-tile__fill" style={{ width: `${p}%` }} />
                  </span>
                </div>
              </div>
            </Frame>
          );
        })}
      </div>
    </div>
  );
}

function ZiswafProporsi({ items, share }: { items: ZiswafItem[]; share: (n: number) => number }) {
  return (
    <div className="zis-bars">
      {items.map((z) => {
        const p = share(z.amount);
        return (
          <div key={z.kind} className="zis-bar">
            <Medallion size={100} arab={ZISWAF_ARABIC[z.kind]} />
            <div className="zis-bar__body">
              <div className="zis-bar__head">
                <span className="zis-bar__label">{z.label}</span>
                <FitText className="zis-bar__amount" text={rupiah(z.amount)} max={44} min={30} />
              </div>
              <div className="zis-bar__track">
                <div className="zis-bar__fill" style={{ width: `${p}%` }} />
              </div>
            </div>
            <span className="zis-pct">{pct(p)}</span>
          </div>
        );
      })}
    </div>
  );
}

const DONUT_COLORS = ["#c09a5b", "#1f6b5c", "#24508f", "#8e3b46", "#6b8e4e"];
const DONUT_R = 78;

function ZiswafDiagram({ items, total, share }: { items: ZiswafItem[]; total: number; share: (n: number) => number }) {
  const circumference = 2 * Math.PI * DONUT_R;
  // Celah kecil antarbagian hanya bila ada lebih dari satu bagian yang terisi.
  const gap = items.filter((z) => share(z.amount) > 0).length > 1 ? 2.5 : 0;
  const segments = items.map((z, i) => ({ ...z, color: DONUT_COLORS[i % DONUT_COLORS.length], length: (share(z.amount) / 100) * circumference }));
  const offsets = segments.map((_, i) => segments.slice(0, i).reduce((sum, s) => sum + s.length, 0));
  return (
    <div className="zis-chart">
      <div className="zis-donut">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="97" stroke="#d9bd84" strokeWidth="1.5" style={{ fill: "var(--surface-warm-0)" }} />
          <circle cx="100" cy="100" r={DONUT_R} fill="none" strokeWidth="26" style={{ stroke: "var(--track)" }} />
          <g transform="rotate(-90 100 100)">
            {segments.map((s, i) =>
              s.length > 0 ? (
                <circle
                  key={s.kind}
                  cx="100"
                  cy="100"
                  r={DONUT_R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="26"
                  strokeDasharray={`${Math.max(s.length - gap, 0.5)} ${circumference}`}
                  strokeDashoffset={-offsets[i]}
                />
              ) : null,
            )}
          </g>
          <circle cx="100" cy="100" r="60" fill="none" stroke="#d9bd84" strokeWidth="1" />
        </svg>
        <div className="zis-donut__center">
          <span className="zis-donut__arab" lang="ar" dir="rtl">
            المجموع
          </span>
          <span className="zis-donut__label">Total ZISWAF</span>
          <FitText className="zis-donut__amount" text={rupiah(total)} max={44} min={24} />
        </div>
      </div>
      <ul className="zis-legend">
        {segments.map((s) => (
          <li key={s.kind}>
            <span className="zis-legend__dot" style={{ background: s.color }} />
            <span className="zis-legend__label clamp-2">{s.label}</span>
            <span className="zis-legend__amount">{rupiah(s.amount)}</span>
            <span className="zis-pct">{pct(share(s.amount))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Ziswaf({ f, layout }: { f: Finance; layout: ZiswafLayout }) {
  const base: ZiswafItem[] = f.ziswaf.map((z) => ({ kind: z.kind, label: ZISWAF_LABELS[z.kind], amount: z.yearIn }));
  const items = layout === "proporsi" || layout === "diagram" ? [...base].sort((a, b) => b.amount - a.amount) : base;
  const total = base.reduce((sum, z) => sum + z.amount, 0);
  const positive = base.reduce((sum, z) => sum + Math.max(0, z.amount), 0);
  const spent = f.ziswaf.reduce((sum, z) => sum + z.yearOut, 0);
  const share = (n: number) => (positive > 0 ? (Math.max(0, n) / positive) * 100 : 0);
  const subtitle =
    layout === "proporsi" ? (
      <>
        Penerimaan tahun {f.year}&nbsp;&nbsp;•&nbsp;&nbsp;<strong className="ziswaf__subtotal">Total {rupiah(total)}</strong>
      </>
    ) : (
      `Penerimaan tahun ${f.year}`
    );
  return (
    <div className={`ziswaf ziswaf--${layout}`}>
      <SlideTitle title="Laporan ZISWAF" subtitle={subtitle} />
      {layout === "mihrab" && <ZiswafMihrab items={items} />}
      {layout === "ringkasan" && <ZiswafRingkasan items={items} total={total} spent={spent} share={share} />}
      {layout === "proporsi" && <ZiswafProporsi items={items} share={share} />}
      {layout === "diagram" && <ZiswafDiagram items={items} total={total} share={share} />}
    </div>
  );
}

const HONORIFIC = /^(bpk|bapak|pak|ibu|bu|sdr|sdri|keluarga|kel|besar|alm|almh|almarhum|almarhumah|h|hj|haji|hajjah|kh|dr|drs|dra|ir|prof|ust|ustadz|ustadzah|pt|cv|ud|yayasan|jamaah|jemaah)\.?$/i;

/** Huruf awal nama tanpa sapaan atau gelar, mis. "Bapak H. Ahmad" → "A". */
export function donorLetter(name: string): string {
  const words = name.split(/\s+/).filter((w) => /\p{L}/u.test(w));
  const word = words.find((w) => !HONORIFIC.test(w)) ?? words[0] ?? "?";
  return [...word][0].toUpperCase();
}

const isAnonymous = (name: string) => /^hamba\s+allah$/i.test(name.trim());

function DonorMark({ name, size }: { name: string; size: number }) {
  const anonymous = isAnonymous(name);
  return (
    <span className="don-mark">
      <Medallion size={size} arab={anonymous ? "عبد الله" : undefined}>
        {!anonymous && (
          <span className="don-mark__huruf" style={{ fontSize: Math.round(size * 0.38) }}>
            {donorLetter(name)}
          </span>
        )}
      </Medallion>
    </span>
  );
}

const nameSize = (name: string) => (name.length <= 24 ? "" : name.length <= 40 ? " is-m" : " is-s");

function DonorDaftar({ donors }: { donors: Donor[] }) {
  return (
    <ul className="don-list">
      {donors.map((d) => (
        <li key={d.id} className="don-row">
          <DonorMark name={d.name} size={96} />
          <span className="don-row__text">
            <span className={`don-row__nama clamp-2${nameSize(d.name)}`}>{d.name}</span>
            <span className="don-row__jumlah">{rupiah(d.amount)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function DonorRingkasan({ donors, all }: { donors: Donor[]; all: Donor[] }) {
  const total = all.reduce((sum, d) => sum + Math.max(0, d.amount), 0);
  return (
    <div className="don-sum">
      <Frame width={1180} height={188} radius={26} spike={26} border={9} active>
        <div className="don-sum__total">
          <Medallion size={136} arab={total > 0 ? "المجموع" : "شكرا"} />
          <div className="don-sum__text">
            <span className="don-sum__label">
              {total > 0 ? `Total donasi dari ${all.length} donatur` : "Jazakumullahu khairan"}
            </span>
            {total > 0 ? (
              <FitText className="don-sum__amount" text={rupiah(total)} max={76} min={48} />
            ) : (
              <span className="don-sum__amount">{all.length} Donatur</span>
            )}
          </div>
          <span className="don-sum__arab" lang="ar" dir="rtl">
            {DOA}
          </span>
        </div>
      </Frame>
      <div className="don-sum__grid">
        {donors.map((d) => (
          <Frame key={d.id} width={578} height={140} radius={20} spike={18} border={5} className="don-tile">
            <div className="don-tile__body">
              <DonorMark name={d.name} size={84} />
              <div className="don-tile__text">
                <span className="don-tile__nama clamp-2">{d.name}</span>
                <FitText className="don-tile__jumlah" text={rupiah(d.amount)} max={36} min={26} />
              </div>
            </div>
          </Frame>
        ))}
      </div>
    </div>
  );
}

function DonorMihrab({ donors }: { donors: Donor[] }) {
  return (
    <div className="don-arches">
      {donors.map((d) => (
        <Arch key={d.id} width={326} height={540} className="don-arch">
          <DonorMark name={d.name} size={150} />
          <div className="don-arch__nama">
            <span className="clamp-3">{d.name}</span>
          </div>
          <OrnamentRule />
          <FitText className="don-arch__jumlah" text={rupiah(d.amount)} max={42} min={28} />
        </Arch>
      ))}
    </div>
  );
}

function DonorPrasasti({ donors }: { donors: Donor[] }) {
  return (
    <Frame width={1364} height={718} radius={30} spike={28} border={9} className="don-plaque">
      <div className="don-plaque__body">
        <span className="don-plaque__arab" lang="ar" dir="rtl">
          {DOA}
        </span>
        <span className="don-plaque__latin">Jazakumullahu khairan</span>
        <OrnamentRule />
        <ul className="don-plaque__list">
          {donors.map((d) => (
            <li key={d.id}>
              <span className="don-plaque__nama clamp-2">{d.name}</span>
              <span className="don-plaque__jumlah">{rupiah(d.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Frame>
  );
}

function Donors({ donors, all, layout }: { donors: Donor[]; all: Donor[]; layout: DonorLayout }) {
  const subtitle = layout === "daftar" || layout === "mihrab" ? THANKS : undefined;
  return (
    <>
      <SlideTitle title="Terima Kasih Para Donatur" subtitle={subtitle} />
      {layout === "daftar" && <DonorDaftar donors={donors} />}
      {layout === "ringkasan" && <DonorRingkasan donors={donors} all={all} />}
      {layout === "mihrab" && <DonorMihrab donors={donors} />}
      {layout === "prasasti" && <DonorPrasasti donors={donors} />}
    </>
  );
}

/** Rekap zakat, infaq, sedekah, wakaf, lalu apresiasi donatur terbaru per halaman. */
export function DonaturPanel({ state, perPageSec }: { state: DisplayState; perPageSec: number }) {
  const f = state.finance;
  const { ziswaf, donatur } = state.display.layouts;
  const pages = donorPages(state);
  // Pratinjau layout donatur di panel pengurus langsung ke halaman donatur.
  const [skipZiswaf] = useState(() => previewFocus() === "donatur" && pages.length > 0);
  const showsZiswaf = hasZiswaf(f) && !skipZiswaf;
  const page = usePager(donaturPages(state, skipZiswaf), perPageSec);
  const donorIndex = page - (showsZiswaf ? 1 : 0);
  if (showsZiswaf && (donorIndex < 0 || !pages.length)) {
    return (
      <div key="ziswaf" className="donatur page-in">
        <Ziswaf f={f} layout={ziswaf} />
      </div>
    );
  }
  const donors = pages[Math.max(0, donorIndex)];
  if (!donors) return null;
  return (
    <div key={`donatur-${donorIndex}`} className={`donatur donatur--${donatur} page-in`}>
      <Donors donors={donors} all={f.donors} layout={donatur} />
    </div>
  );
}
