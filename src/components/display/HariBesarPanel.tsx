"use client";

import { useMemo } from "react";
import type { DisplayState } from "@/lib/types";
import { ISLAMIC_DAY_COUNT } from "@/lib/layouts";
import { HIJRI_MONTHS, hijriCalendar } from "@/lib/hijri";
import { upcomingIslamicDays, type UpcomingIslamicDay } from "@/lib/islamic-days";
import { formatGregorian, shortMonthLabel, witaDateStr, witaToMs } from "@/lib/time";
import { Arch, FitText, KgJenis, Medallion, OrnamentRule, SisaPill, SlideTitle, countdownLabel } from "./ornaments";

const ARABIC: Record<string, string> = {
  "tahun-baru": "رأس السنة الهجرية",
  maulid: "المولد النبوي",
  "isra-miraj": "الإسراء والمعراج",
  "nisfu-syaban": "نصف شعبان",
  ramadhan: "رمضان",
  "nuzulul-quran": "نزول القرآن",
  "idul-fitri": "عيد الفطر",
  arafah: "يوم عرفة",
  "idul-adha": "عيد الأضحى",
};

const hijriLabel = (e: UpcomingIslamicDay) => `${e.hijri.day} ${HIJRI_MONTHS[e.hijri.month - 1]} ${e.hijri.year} H`;
/** "Ahad, 12 Juli 2026". */
const gregorian = (e: UpcomingIslamicDay) => formatGregorian(witaToMs(e.date, "12:00"));
/** "12 Juli 2026" tanpa nama hari. */
const gregorianDate = (e: UpcomingIslamicDay) => gregorian(e).split(", ")[1] ?? e.date;
const arabicDigits = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);

function Arab({ dayKey, className }: { dayKey: string; className: string }) {
  const text = ARABIC[dayKey];
  return text ? (
    <span className={className} lang="ar" dir="rtl">
      {text}
    </span>
  ) : null;
}

/** Hari besar terdekat sebagai sorotan, empat berikutnya sebagai kartu. */
function Sorotan({ events }: { events: UpcomingIslamicDay[] }) {
  const [next, ...rest] = events;
  return (
    <div className="hb-spot">
      <div className="hb-hero">
        <div className="hb-hero__count">
          {next.daysLeft <= 1 ? (
            <span className="hb-hero__now">{countdownLabel(next.daysLeft)}</span>
          ) : (
            <>
              <span className="hb-hero__num">{next.daysLeft}</span>
              <span className="hb-hero__unit">hari lagi</span>
            </>
          )}
        </div>
        <div className="hb-hero__info">
          <span className="hb-hero__eyebrow">Hari Besar Terdekat</span>
          <span className="hb-hero__nama clamp-2">{next.name}</span>
          <Arab dayKey={next.key} className="hb-hero__arab" />
          <span className="hb-hero__tgl">{gregorian(next)}</span>
          <span className="hb-hero__hijri">{hijriLabel(next)}</span>
        </div>
      </div>
      {rest.length > 0 && (
        <>
          <KgJenis className="hb-spot__label">Berikutnya</KgJenis>
          <ul className="hb-cards">
            {rest.map((e) => (
              <li key={e.key} className="hb-card">
                <span className="hb-card__nama clamp-2">{e.name}</span>
                <span className="hb-card__tgl">{gregorianDate(e)}</span>
                <SisaPill days={e.daysLeft} />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Daftar tanggal Masehi dan Hijriah; yang terdekat disorot. */
function Daftar({ events }: { events: UpcomingIslamicDay[] }) {
  return (
    <ol className="hb-list">
      {events.map((e, i) => (
        <li key={e.key} className={`hb-row${i === 0 ? " is-next" : ""}`}>
          <span className="hb-row__date">
            <span className="hb-row__tgl">{Number(e.date.slice(8, 10))}</span>
            <span className="hb-row__bulan">{shortMonthLabel(e.date)}</span>
          </span>
          <span className="hb-row__text">
            <span className="hb-row__head">
              <FitText className="hb-row__nama" text={e.name} max={40} min={28} />
              <Arab dayKey={e.key} className="hb-row__arab" />
            </span>
            <span className="hb-row__meta">
              {gregorian(e)}
              <span className="sep-dot" aria-hidden="true" />
              {hijriLabel(e)}
            </span>
          </span>
          <SisaPill days={e.daysLeft} />
        </li>
      ))}
    </ol>
  );
}

/** Garis waktu emas; kartu bergantian di atas dan di bawah garis. */
function Linimasa({ events }: { events: UpcomingIslamicDay[] }) {
  return (
    <div className="hb-tl" style={{ gridTemplateColumns: `repeat(${events.length}, minmax(0, 1fr))` }}>
      <span className="hb-tl__line" aria-hidden="true" />
      {events.map((e, i) => (
        <div
          key={e.key}
          className={`hb-tl__item ${i % 2 === 0 ? "is-up" : "is-down"}${i === 0 ? " is-next" : ""}`}
          style={{ gridColumn: i + 1 }}
        >
          <div className="hb-tl__card">
            <span className="hb-tl__nama clamp-2">{e.name}</span>
            <Arab dayKey={e.key} className="hb-tl__arab" />
            <span className="hb-tl__tgl">{gregorian(e)}</span>
            <span className="hb-tl__hijri">{hijriLabel(e)}</span>
            <SisaPill days={e.daysLeft} />
          </div>
          <span className="hb-tl__node" aria-hidden="true">
            {i === 0 ? <Medallion size={58} /> : <span className="hb-tl__diamond" />}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Satu lengkung per hari besar dengan tanggal Hijriah di medalion. */
function Mihrab({ events }: { events: UpcomingIslamicDay[] }) {
  return (
    <div className="hb-arches">
      {events.map((e) => (
        <Arch key={e.key} width={300} height={640} className="hb-arch">
          <Medallion size={150} arab={arabicDigits(e.hijri.day)} />
          <span className="hb-arch__hijri">
            {HIJRI_MONTHS[e.hijri.month - 1]} {e.hijri.year} H
          </span>
          <OrnamentRule />
          <span className="hb-arch__nama clamp-2">{e.name}</span>
          <Arab dayKey={e.key} className="hb-arch__arab" />
          <span className="hb-arch__hari">{gregorian(e).split(", ")[0]}</span>
          <span className="hb-arch__tgl">{gregorianDate(e)}</span>
          <SisaPill days={e.daysLeft} />
        </Arch>
      ))}
    </div>
  );
}

export function HariBesarPanel({ state, now }: { state: DisplayState; now: number }) {
  const layout = state.display.layouts.haribesar;
  const count = ISLAMIC_DAY_COUNT[layout];
  const today = witaDateStr(now);
  const { hijriOffset, hijriMonths, hijriSource, khgt, islamicDays } = state.settings;
  // Salinan offline dari versi lama belum punya `islamicDays`.
  const hidden = islamicDays?.hidden;
  const events = useMemo(
    () => upcomingIslamicDays(witaToMs(today, "12:00"), hijriCalendar({ hijriOffset, hijriMonths, hijriSource, khgt }), count, hidden),
    [today, hijriOffset, hijriMonths, hijriSource, khgt, count, hidden],
  );
  if (!events.length) return null;

  return (
    <div className={`hari-besar hari-besar--${layout}`}>
      <SlideTitle title="Kalender Hari Besar Islam" />
      {layout === "daftar" && <Daftar events={events} />}
      {layout === "linimasa" && <Linimasa events={events} />}
      {layout === "mihrab" && <Mihrab events={events} />}
      {layout === "sorotan" && <Sorotan events={events} />}
    </div>
  );
}
