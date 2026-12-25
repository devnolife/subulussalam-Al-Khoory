"use client";

import { useId, type ReactNode } from "react";
import {
  CalendarClock,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Sun,
  WifiOff,
} from "lucide-react";
import { PRAYER_LABELS, displayLabel, type DisplayState, type PrayerKey } from "@/lib/types";
import { formatClock, formatGregorian, witaParts, witaToMs } from "@/lib/time";
import { HIJRI_MONTHS, hijriCalendar, hijriParts } from "@/lib/hijri";
import { Divider, FitText, Frame, OrnamentRule, archPath } from "./ornaments";

/** Foto masjid di bagian atas tampilan beranda. */
export const HERO_PHOTO = "/masjid/slide/masjid-subulussalam-al-khoory.jpg";

const SIDE_KEYS: PrayerKey[] = ["subuh", "terbit", "dzuhur", "ashar", "maghrib", "isya"];
const ROW_KEYS: PrayerKey[] = ["imsak", ...SIDE_KEYS];

/** Hari Jum'at, Dzuhur ditulis "Jum'at". */
function prayerLabel(key: PrayerKey, now: number): string {
  return key === "dzuhur" && witaParts(now).weekday === 5 ? "Jum'at" : PRAYER_LABELS[key];
}

/** Ikon cuaca dari kode WMO Open-Meteo. */
function WeatherGlyph({ code }: { code: number }) {
  const props = { strokeWidth: 1.8, "aria-hidden": true } as const;
  if (code === 0) return <Sun {...props} />;
  if (code <= 2) return <CloudSun {...props} />;
  if (code === 3) return <Cloud {...props} />;
  if (code <= 48) return <CloudFog {...props} />;
  if (code <= 57) return <CloudDrizzle {...props} />;
  if (code >= 95) return <CloudLightning {...props} />;
  return <CloudRain {...props} />;
}

/** Tanggal Masehi, tanggal Hijriah, dan jam berdetik. */
export function ClockBlock({ state, now, variant }: { state: DisplayState; now: number; variant: "row" | "stack" }) {
  const h = hijriParts(now, hijriCalendar(state.settings));
  return (
    <div className={`clock-block clock-block--${variant}`} role="timer" aria-label="Waktu saat ini">
      <div className="clock-block__dates">
        <div>{formatGregorian(now)}</div>
        <div>
          {h.day} {HIJRI_MONTHS[h.month - 1]} {h.year}
        </div>
      </div>
      <div className="clock gold-text">{formatClock(now)}</div>
    </div>
  );
}

/**
 * Jadwal sholat dalam bingkai emas. Waktu berikutnya diisi emas tua; setelah Isya, yang disorot
 * adalah waktu pertama esok hari beserta jam esok hari.
 */
export function PrayerFrames({
  state,
  now,
  variant,
}: {
  state: DisplayState;
  now: number;
  /** row: tujuh sebaris (beranda), column: enam bersusun (samping modul), grid: tujuh dalam dua kolom (beranda mihrab). */
  variant: "row" | "column" | "grid";
}) {
  const { today, tomorrow } = state.prayer;
  const keys = variant === "column" ? SIDE_KEYS : ROW_KEYS;
  const upcoming = keys.find((k) => witaToMs(today.date, today.times[k]) > now);
  const next = upcoming ?? keys[0];
  const size =
    variant === "row"
      ? { width: keys.length > 6 ? 238 : 262, height: 132 }
      : variant === "grid"
        ? { width: 452, height: 100 }
        : { width: 330, height: 92 };

  return (
    <ol className={`prayers prayers--${variant}`} aria-label="Jadwal sholat hari ini">
      {keys.map((key) => {
        const active = key === next;
        return (
          <li key={key} aria-current={active ? "time" : undefined}>
            <Frame {...size} active={active} spike={variant === "column" ? 10 : 12}>
              <div className="prayer">
                <span className="prayer__name">{prayerLabel(key, now)}</span>
                <span className="prayer__time">{active && !upcoming ? tomorrow.times[key] : today.times[key]}</span>
                {active && <span className="sr-only">, waktu sholat berikutnya</span>}
              </div>
            </Frame>
          </li>
        );
      })}
    </ol>
  );
}

/** Peringatan kecil: layar offline atau jadwal memakai perhitungan lokal. */
function StatusChips({ state, offline }: { state: DisplayState; offline: boolean }) {
  return (
    <>
      {state.demo && <span className="status-chip status-chip--demo">Simulasi · data contoh</span>}
      {offline && (
        <span className="status-chip">
          <WifiOff aria-hidden="true" />
          Mode offline
        </span>
      )}
      {state.prayer.today.source === "offline" && (
        <span className="status-chip">
          <CalendarClock aria-hidden="true" />
          Jadwal perhitungan lokal
        </span>
      )}
    </>
  );
}

function Topbar({ state, offline }: { state: DisplayState; offline: boolean }) {
  const { mosque, location } = state.settings;
  // Cuaca dari salinan lama bisa berjam-jam basi; saat offline lebih baik tidak ditampilkan.
  const weather = offline ? null : state.weather;
  return (
    <header className="topbar">
      <div className="topbar__brand">
        <FitText as="h1" className="masjid-name masjid-name--fit" text={mosque.name} max={58} min={38} />
      </div>
      <div className="topbar__status">
        <StatusChips state={state} offline={offline} />
        {weather && (
          <div className="weather">
            <WeatherGlyph code={weather.code} />
            <div>
              <div className="weather__temp">{weather.temperature}°C</div>
              <span className="weather__label">
                {weather.label}, {location.cityName}
              </span>
            </div>
          </div>
        )}
        <span className="topbar__tv">{displayLabel(state.display)}</span>
      </div>
    </header>
  );
}

/** Foto masjid di dalam lengkung mihrab bertepi emas. */
function ArchPhoto({ width, height, arch }: { width: number; height: number; arch: number }) {
  const id = `ap${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const path = (n: number) => archPath(n, n, width - n * 2, height - n * 2, arch - n * 0.6, Math.max(26 - n, 8));
  return (
    <svg className="home-mihrab__arch" width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2d9a6" />
          <stop offset="0.45" stopColor="#c09a5b" />
          <stop offset="1" stopColor="#7a5726" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <path d={path(12)} />
        </clipPath>
      </defs>
      <path d={path(0)} fill={`url(#${id}g)`} />
      <image
        href={HERO_PHOTO}
        x="12"
        y="12"
        width={width - 24}
        height={height - 24}
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${id}c)`}
      />
      <path d={path(24)} fill="none" stroke="#f2d9a6" strokeOpacity="0.8" strokeWidth="2" />
    </svg>
  );
}

/** Beranda tanpa foto: nama masjid, tanggal, dan jam besar di tengah. */
function HomeJam({ state, now, offline }: { state: DisplayState; now: number; offline: boolean }) {
  const h = hijriParts(now, hijriCalendar(state.settings));
  return (
    <div className="home home--jam">
      <div className="home-jam__head">
        <FitText as="h1" className="masjid-name masjid-name--fit" text={state.settings.mosque.name} max={72} min={44} />
      </div>
      <div className="home__status">
        <StatusChips state={state} offline={offline} />
      </div>
      <Divider className="home-jam__divider" />
      <div className="home-jam__clock" role="timer" aria-label="Waktu saat ini">
        <div className="home-jam__dates">
          <span>{formatGregorian(now)}</span>
          <span className="sep-dot" aria-hidden="true" />
          <span>
            {h.day} {HIJRI_MONTHS[h.month - 1]} {h.year} H
          </span>
        </div>
        <div className="clock gold-text">{formatClock(now)}</div>
        <OrnamentRule />
      </div>
      <PrayerFrames state={state} now={now} variant="row" />
    </div>
  );
}

/** Beranda mihrab: foto dalam lengkung di kiri; nama masjid, jam, dan tujuh waktu sholat di kanan. */
function HomeMihrab({ state, now, offline }: { state: DisplayState; now: number; offline: boolean }) {
  return (
    <div className="home home--mihrab">
      <ArchPhoto width={700} height={910} arch={300} />
      <div className="home-mihrab__side">
        <FitText as="h1" className="masjid-name masjid-name--fit" text={state.settings.mosque.name} max={64} min={38} />
        <div className="home-mihrab__status">
          <StatusChips state={state} offline={offline} />
        </div>
        <OrnamentRule />
        <ClockBlock state={state} now={now} variant="stack" />
        <PrayerFrames state={state} now={now} variant="grid" />
      </div>
    </div>
  );
}

/** Beranda: foto masjid, nama, jam besar, dan jadwal sholat sebaris (atau layout lain, lihat SLIDE_LAYOUTS.beranda). */
export function Home({ state, now, offline }: { state: DisplayState; now: number; offline: boolean }) {
  const layout = state.display.layouts.beranda;
  if (layout === "jam") return <HomeJam state={state} now={now} offline={offline} />;
  if (layout === "mihrab") return <HomeMihrab state={state} now={now} offline={offline} />;
  return (
    <div className="home">
      <div className="home__hero">
        {/* eslint-disable-next-line @next/next/no-img-element -- Foto statis selebar layar. */}
        <img className="home__photo" src={HERO_PHOTO} alt="" />
        <div className="home__fade" />
        <div className="home__title">
          <FitText as="h1" className="masjid-name masjid-name--fit" text={state.settings.mosque.name} max={68} min={38} />
        </div>
      </div>
      <div className="home__status">
        <StatusChips state={state} offline={offline} />
      </div>
      <Divider className="home__divider" />
      <ClockBlock state={state} now={now} variant="row" />
      <PrayerFrames state={state} now={now} variant="row" />
    </div>
  );
}

/** Tata letak modul: kop di atas, jam dan jadwal di kiri, konten di kanan. */
export function SideLayout({
  state,
  now,
  offline,
  contentKey,
  children,
}: {
  state: DisplayState;
  now: number;
  offline: boolean;
  contentKey: string;
  children: ReactNode;
}) {
  return (
    <div className="layout">
      <Topbar state={state} offline={offline} />
      <Divider className="layout__divider" />
      <aside className="sidebar">
        <ClockBlock state={state} now={now} variant="stack" />
        <PrayerFrames state={state} now={now} variant="column" />
      </aside>
      <main key={contentKey} className="content">
        {children}
      </main>
    </div>
  );
}
