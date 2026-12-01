"use client";

import type { ReactNode } from "react";
import { BookOpenText, CalendarDays, Clock3, MapPin, Mic2, UserRound } from "lucide-react";
import { IED_LABELS, type DisplayTarawih } from "@/lib/types";
import type { SlideLayouts } from "@/lib/layouts";
import type { FastingDay, NightTarawih, RamadhanView } from "@/lib/ramadhan";
import { formatDateStr, formatGregorian, witaToMs } from "@/lib/time";
import { WEEKDAYS, weekdayOf } from "@/lib/kajian";
import { Arch, Frame, KgFact, KgJenis, Medallion, SlideTitle, countdownLabel } from "./ornaments";

const dayDate = (date: string) => `${WEEKDAYS[weekdayOf(date)]}, ${formatDateStr(date)}`;

function untilLabel(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} jam ${m} menit` : `${m} menit`;
}

function FastingCard({ fasting, now }: { fasting: FastingDay; now: number }) {
  const left = witaToMs(fasting.date, fasting.maghrib) - now;
  const today = fasting.when === "today";
  return (
    <article className="rmd-hero">
      <span className="rmd-hero__eyebrow">{today ? "Puasa hari ini" : "Puasa besok"}</span>
      <h3 className="rmd-hero__title">Hari ke-{fasting.day}</h3>
      <span className="rmd-hero__meta">{formatGregorian(witaToMs(fasting.date, "12:00"))}</span>
      <div className="rmd-times">
        <div className="rmd-time">
          <span>Imsak</span>
          <strong>{fasting.imsak}</strong>
        </div>
        <div className="rmd-time rmd-time--accent">
          <span>Berbuka</span>
          <strong>{fasting.maghrib}</strong>
        </div>
      </div>
      <p className="rmd-hero__foot">
        {today && left > 0 ? (
          <>
            Berbuka <b>{untilLabel(left)}</b> lagi
          </>
        ) : (
          "Jangan lupa makan sahur sebelum imsak"
        )}
      </p>
    </article>
  );
}

/**
 * - `wide`/`large`: kartu utama berlatar emas.
 * - `compact`: kartu pendamping krem di kolom kanan.
 */
type Variant = "wide" | "large" | "compact";

function Card({ variant, eyebrow, title, children }: { variant: Variant; eyebrow: string; title?: string; children: ReactNode }) {
  if (variant === "compact") {
    return (
      <div className="rmd-card tv-card">
        <h3 className="rmd-card__title">{title ? `${title} · ${eyebrow}` : eyebrow}</h3>
        {children}
      </div>
    );
  }
  return (
    <article className="rmd-hero">
      <span className="rmd-hero__eyebrow">{eyebrow}</span>
      {title && <h3 className="rmd-hero__title">{title}</h3>}
      {children}
    </article>
  );
}

function TarawihCard({ t, variant }: { t: NightTarawih<DisplayTarawih>; variant: Variant }) {
  return (
    <Card variant={variant} eyebrow={t.night ? `Tarawih malam ke-${t.night}` : "Tarawih malam ini"}>
      <div className="rmd-facts">
        {t.imam && (
          <KgFact icon={UserRound} label="Imam">
            {t.imam}
          </KgFact>
        )}
        {t.presenter && (
          <KgFact icon={Mic2} photo={t.presenter.photo} label="Penceramah">
            {t.presenter.name}
          </KgFact>
        )}
        {t.theme && (
          <KgFact icon={BookOpenText} label="Tema">
            {t.theme}
          </KgFact>
        )}
      </div>
    </Card>
  );
}

type IedInfo = NonNullable<RamadhanView<DisplayTarawih>["ied"]>;

function IedCard({ ied, variant }: { ied: IedInfo; variant: Variant }) {
  const compact = variant === "compact";
  return (
    <Card variant={variant} eyebrow={countdownLabel(ied.daysLeft)} title={`Sholat ${IED_LABELS[ied.kind]}`}>
      <div className={`rmd-facts${variant === "wide" ? " rmd-facts--split" : ""}`}>
        <KgFact icon={CalendarDays} label="Waktu">
          {dayDate(ied.date)}
          {ied.time ? `, ${ied.time} WITA` : ""}
        </KgFact>
        {ied.location && (
          <KgFact icon={MapPin} label="Tempat">
            {ied.location}
          </KgFact>
        )}
        {ied.khatib && (
          <KgFact icon={Mic2} label="Khatib">
            {ied.khatib}
          </KgFact>
        )}
        {ied.imam && (
          <KgFact icon={UserRound} label="Imam">
            {ied.imam}
          </KgFact>
        )}
      </div>
      {!compact && ied.note && <p className="rmd-hero__meta clamp-2">{ied.note}</p>}
    </Card>
  );
}

function UpcomingList({ items }: { items: NightTarawih<DisplayTarawih>[] }) {
  return (
    <div className="rmd-card tv-card">
      <h3 className="rmd-card__title">
        <Clock3 aria-hidden="true" />
        Petugas tarawih berikutnya
      </h3>
      <ul className="rmd-list">
        {items.map((t) => (
          <li key={t.id}>
            <span className="rmd-list__when">
              {t.night ? `Malam ke-${t.night}` : dayDate(t.date)}
              {t.night && <small>{formatDateStr(t.date)}</small>}
            </span>
            <span className="rmd-list__who">
              {t.imam || t.presenter?.name || "Belum diisi"}
              {t.imam && t.presenter && <small>Ceramah: {t.presenter.name}</small>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type View = RamadhanView<DisplayTarawih>;

function BerbukaNote({ fasting, now }: { fasting: FastingDay; now: number }) {
  const left = witaToMs(fasting.date, fasting.maghrib) - now;
  return fasting.when === "today" && left > 0 ? (
    <>
      Berbuka <b>{untilLabel(left)}</b> lagi
    </>
  ) : (
    <>Jangan lupa makan sahur sebelum imsak</>
  );
}

const tarawihLabel = (t: NightTarawih<DisplayTarawih>) => (t.night ? `Tarawih malam ke-${t.night}` : "Tarawih malam ini");

/** Layout mihrab: hari puasa, imsak, dan berbuka di lengkung besar; tarawih dan sholat Ied di bawah. */
function RamadhanMihrab({ view, fasting, now }: { view: View; fasting: FastingDay; now: number }) {
  const { tonight, ied } = view;
  return (
    <div className="kg-center">
      <Arch width={1180} height={812} arch={230} className="rmd-mihrab">
        <Medallion size={118} arab="رمضان" />
        <KgJenis>{fasting.when === "today" ? "Puasa hari ini" : "Puasa besok"}</KgJenis>
        <h3 className="rmd-mihrab__day">Hari ke-{fasting.day}</h3>
        <span className="rmd-mihrab__date">{formatGregorian(witaToMs(fasting.date, "12:00"))}</span>
        <div className="rmd-mihrab__times">
          <div className="rmd-mihrab__time">
            <span>Imsak</span>
            <strong>{fasting.imsak}</strong>
          </div>
          <span className="rmd-mihrab__sep" aria-hidden="true" />
          <div className="rmd-mihrab__time rmd-mihrab__time--accent">
            <span>Berbuka</span>
            <strong>{fasting.maghrib}</strong>
          </div>
        </div>
        <p className="rmd-mihrab__foot">
          <BerbukaNote fasting={fasting} now={now} />
        </p>
        {(tonight || ied) && (
          <div className="kg-facts">
            {tonight && (
              <KgFact icon={UserRound} kind="tarawih" label={tarawihLabel(tonight)}>
                {tonight.imam ? `Imam ${tonight.imam}` : tonight.presenter?.name || "Ba'da Isya"}
              </KgFact>
            )}
            {tonight?.imam && tonight.presenter && (
              <KgFact icon={Mic2} photo={tonight.presenter.photo} kind="ceramah" label="Penceramah">
                {tonight.presenter.name}
              </KgFact>
            )}
            {ied && (
              <KgFact icon={CalendarDays} kind="ied" label={`Sholat ${IED_LABELS[ied.kind]}`}>
                {countdownLabel(ied.daysLeft)}, {formatDateStr(ied.date)}
              </KgFact>
            )}
          </div>
        )}
      </Arch>
    </div>
  );
}

/** Layout jadwal: tiga ubin sejajar (imsak, berbuka, tarawih) dan pita sholat Ied. */
function RamadhanJadwal({ view, fasting, now, title }: { view: View; fasting: FastingDay; now: number; title: string }) {
  const { tonight, ied } = view;
  const tile = { width: 420, height: 340, radius: 24, spike: 22, border: 7 };
  return (
    <div className="rmd rmd--jadwal">
      <SlideTitle
        title={title}
        subtitle={`${fasting.when === "today" ? "Puasa hari ini" : "Puasa besok"}, hari ke-${fasting.day} · ${dayDate(fasting.date)}`}
      />
      <div className="rmd-tiles">
        <Frame {...tile} className="rmd-tile">
          <div className="rmd-tile__body">
            <Medallion size={104} arab="إمساك" />
            <span className="rmd-tile__label">Imsak</span>
            <strong className="rmd-tile__time">{fasting.imsak}</strong>
          </div>
        </Frame>
        <Frame {...tile} active className="rmd-tile">
          <div className="rmd-tile__body">
            <Medallion size={104} arab="إفطار" />
            <span className="rmd-tile__label">Berbuka</span>
            <strong className="rmd-tile__time">{fasting.maghrib}</strong>
          </div>
        </Frame>
        <Frame {...tile} className="rmd-tile">
          <div className="rmd-tile__body">
            <Medallion size={104} arab="تراويح" />
            <span className="rmd-tile__label">{tonight ? tarawihLabel(tonight) : "Tarawih"}</span>
            <strong className="rmd-tile__who clamp-2">{tonight?.imam || tonight?.presenter?.name || "Ba'da Isya"}</strong>
          </div>
        </Frame>
      </div>
      <p className="rmd-jadwal__foot">
        <BerbukaNote fasting={fasting} now={now} />
      </p>
      {ied && (
        <div className="fin-strip rmd-jadwal__strip">
          <span>
            Sholat {IED_LABELS[ied.kind]} <strong>{countdownLabel(ied.daysLeft)}</strong>
          </span>
          <span className="sep-dot" aria-hidden="true" />
          <span>
            {dayDate(ied.date)}
            {ied.time ? `, ${ied.time} WITA` : ""}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Info puasa (imsak/berbuka), petugas tarawih, dan sholat Ied; hanya tampil di musimnya.
 * Layout mihrab dan jadwal dipakai selama ada hari puasa; di luar itu (mis. menjelang Ied) tampil sorotan.
 */
export function RamadhanPanel({
  view,
  now,
  layout = "sorotan",
}: {
  view: RamadhanView<DisplayTarawih> | null;
  now: number;
  layout?: SlideLayouts["ramadhan"];
}) {
  if (!view) return null;
  const { fasting, tonight, upcoming, ied } = view;
  const title = view.ramadhanYear ? `Ramadhan ${view.ramadhanYear} H` : ied ? IED_LABELS[ied.kind] : "Ramadhan";
  if (fasting && layout === "mihrab") return <RamadhanMihrab view={view} fasting={fasting} now={now} />;
  if (fasting && layout === "jadwal") return <RamadhanJadwal view={view} fasting={fasting} now={now} title={title} />;

  // Kartu utama di kiri, sisanya bertumpuk di kanan (maksimal dua).
  type Block = "fasting" | "tonight" | "ied" | "upcoming";
  let main: Block | undefined = fasting ? "fasting" : ied ? "ied" : tonight ? "tonight" : undefined;
  const side: Block[] = [];
  if (tonight && main !== "tonight") side.push("tonight");
  if (ied && main !== "ied") side.push("ied");
  if (side.length < 2 && upcoming.length) side.push("upcoming");
  main ??= side.shift();
  if (!main) return null;
  const wide = side.length === 0;

  const render = (block: Block, variant: Variant): ReactNode => {
    switch (block) {
      case "fasting":
        return fasting && <FastingCard key={block} fasting={fasting} now={now} />;
      case "tonight":
        return tonight && <TarawihCard key={block} t={tonight} variant={variant} />;
      case "ied":
        return ied && <IedCard key={block} ied={ied} variant={variant} />;
      case "upcoming":
        return <UpcomingList key={block} items={upcoming.slice(0, tonight ? 2 : 3)} />;
    }
  };

  return (
    <div className="rmd">
      <SlideTitle title={title} />
      <div className={`rmd__grid${wide ? " rmd__grid--wide" : ""}`}>
        {render(main, wide ? "wide" : "large")}
        {!wide && <div className="rmd__side">{side.map((block) => render(block, "compact"))}</div>}
      </div>
    </div>
  );
}

