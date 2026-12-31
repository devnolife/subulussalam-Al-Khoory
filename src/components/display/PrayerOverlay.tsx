"use client";

import { Grip, PhoneOff, TriangleAlert, Volume2 } from "lucide-react";
import type { PrayerPhase } from "@/lib/prayer/schedule";
import { PRAYER_LABELS, type DisplayState, type FardhKey } from "@/lib/types";
import { formatClock, formatDuration } from "@/lib/time";
import { ArchOutline, FitText, Frame, OrnamentRule, Pattern } from "./ornaments";

const DOA_ADZAN = {
  arabic:
    "اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
  translation:
    "\"Ya Allah, Tuhan pemilik seruan yang sempurna ini dan shalat yang akan didirikan, berikanlah kepada Nabi Muhammad al-wasilah dan keutamaan, dan bangkitkanlah beliau pada kedudukan terpuji yang telah Engkau janjikan.\" (HR. Al-Bukhari)",
};

const SHALAT_ARABIC: Record<FardhKey, string> = {
  subuh: "صلاة الصبح",
  dzuhur: "صلاة الظهر",
  ashar: "صلاة العصر",
  maghrib: "صلاة المغرب",
  isya: "صلاة العشاء",
};

const SHAF = {
  arabic: "سَوُّوا صُفُوفَكُمْ، فَإِنَّ تَسْوِيَةَ الصُّفُوفِ مِنْ إِقَامَةِ الصَّلَاةِ",
  translation: "\"Luruskanlah shaf-shaf kalian, karena lurusnya shaf termasuk bagian dari mendirikan shalat.\" (HR. Al-Bukhari)",
};

const KHUTBAH = {
  arabic: "إِذَا قُلْتَ لِصَاحِبِكَ يَوْمَ الْجُمُعَةِ أَنْصِتْ وَالْإِمَامُ يَخْطُبُ فَقَدْ لَغَوْتَ",
  translation:
    "\"Jika engkau berkata kepada temanmu 'diamlah' pada hari Jum'at saat imam berkhutbah, maka engkau telah berbuat sia-sia.\" (HR. Al-Bukhari dan Muslim)",
};

/** Detik terakhir hitung mundur Iqamah yang diberi warna peringatan. */
const ALARM_SEC = 10;

/** Layar penuh saat waktu sholat: Adzan, doa setelah adzan, hitung mundur Iqamah, lalu sholat/khutbah. */
export function PrayerOverlay({
  phase,
  now,
  state,
}: {
  phase: Exclude<PrayerPhase, { kind: "normal" }>;
  now: number;
  state: DisplayState;
}) {
  const name = PRAYER_LABELS[phase.prayer];
  const { adzanSec, doaSec } = state.settings.prayer;

  if (phase.kind === "shalat") {
    const khutbah = state.settings.prayer.khutbah;
    const custom = phase.khutbah && khutbah?.mode === "teks" ? khutbah : null;
    // Sengaja gelap dan tenang agar tidak mengganggu kekhusyukan.
    const hadith = phase.khutbah ? KHUTBAH : SHAF;
    const title = phase.khutbah ? "Khutbah Jum'at" : phase.isJumat ? "Sholat Jum'at" : `Sholat ${name}`;
    return (
      <div className="overlay overlay--dark">
        <Pattern />
        <div className="overlay__dark-bar">
          <span className="overlay__dark-masjid">{state.settings.mosque.name}</span>
          <span className="overlay__clock-small">{formatClock(now)}</span>
        </div>
        <span className="overlay__rule overlay__rule--top" />
        <span className="overlay__rule overlay__rule--bottom" />
        <div className="sholat">
          <ArchOutline className="sholat__arch" width={1300} height={820} arch={300} />
          {custom ? (
            <KhutbahText title={custom.title} text={custom.text} />
          ) : (
            <div className="sholat__content">
              <p className="sholat__arab" lang="ar" dir="rtl">
                {phase.khutbah ? "خطبة الجمعة" : phase.isJumat ? "صلاة الجمعة" : SHALAT_ARABIC[phase.prayer]}
              </p>
              <FitText
                as="h1"
                className="overlay__dark-title"
                text={`${title} Sedang Berlangsung`}
                max={76}
                min={50}
              />
              <OrnamentRule />
              <p className="sholat__hadits" lang="ar" dir="rtl">
                {hadith.arabic}
              </p>
              <p className="sholat__arti">{hadith.translation}</p>
              <div className="sholat__chips">
                {phase.khutbah ? (
                  <span className="sholat__chip">
                    <Volume2 aria-hidden="true" />
                    Diam dan dengarkan khutbah
                  </span>
                ) : (
                  <span className="sholat__chip">
                    <Grip aria-hidden="true" />
                    Luruskan dan rapatkan shaf
                  </span>
                )}
                <span className="sholat__chip">
                  <PhoneOff aria-hidden="true" />
                  Nonaktifkan handphone
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  let center;
  if (phase.kind === "adzan") {
    center = (
      <div className="overlay__center">
        <div className="overlay__time gold-text">{formatClock(phase.endsAt - adzanSec * 1000, false)}</div>
        <Frame width={900} height={240} radius={26} spike={30} border={10} active>
          <h1 className="overlay__badge-text">Adzan {phase.isJumat ? "Jum'at" : name}</h1>
        </Frame>
      </div>
    );
  } else if (phase.kind === "doa") {
    center = (
      <div className="overlay__center overlay__center--doa">
        <Frame width={760} height={150} radius={22} spike={24} border={8} active>
          <h1 className="overlay__badge-text overlay__badge-text--sm">Doa Setelah Adzan</h1>
        </Frame>
        <p className="overlay__arab" lang="ar" dir="rtl">
          {DOA_ADZAN.arabic}
        </p>
        <p className="overlay__arti">{DOA_ADZAN.translation}</p>
        <p className="overlay__note">
          Iqamah {name} pukul {formatClock(phase.iqamahAt, phase.iqamahAt % 60_000 !== 0)}
        </p>
      </div>
    );
  } else {
    const left = phase.endsAt - now;
    const seconds = Math.ceil(left / 1000);
    const alarm = seconds <= ALARM_SEC;
    const adzanAt = phase.startsAt - ((doaSec ?? 0) + adzanSec) * 1000;
    center = (
      <div className="overlay__center">
        <Frame width={900} height={200} radius={24} spike={28} border={10} active>
          <h1 className="overlay__badge-text overlay__badge-text--sm">Menuju Iqamah {name}</h1>
        </Frame>
        <div
          key={alarm ? seconds : "countdown"}
          className={`overlay__countdown ${alarm ? "overlay__countdown--alarm" : "gold-text"}`}
          role="timer"
        >
          <span className="sr-only">Iqamah dalam </span>
          {formatDuration(left)}
        </div>
        <div className="overlay__note">
          {alarm ? "Iqamah segera dimulai" : `Adzan ${formatClock(adzanAt, false)}`} &nbsp;•&nbsp; Luruskan dan rapatkan shaf
        </div>
      </div>
    );
  }

  return (
    <div className="overlay">
      <Pattern />
      <div className="overlay__glow" />
      <span className="overlay__rule overlay__rule--top" />
      <span className="overlay__rule overlay__rule--bottom" />
      {center}
    </div>
  );
}

/** Judul dan pesan sendiri pengurus, pengganti tulisan bawaan layar khutbah Jum'at. */
function KhutbahText({ title, text }: { title: string; text: string }) {
  return (
    <div className="sholat__content">
      <FitText as="h1" className="overlay__dark-title" text={title || "Khutbah Jum'at Sedang Berlangsung"} max={76} min={44} />
      {text && (
        <>
          <OrnamentRule />
          <p className="sholat__pesan">{text}</p>
        </>
      )}
    </div>
  );
}

/** Menggantikan panel konten; jam dan jadwal sholat di samping tetap terlihat. */
export function EmergencyPanel({ text }: { text: string }) {
  return (
    <div role="alert" className="alert-card tv-card">
      <div className="alert-card__head">
        <span className="alert-card__icon">
          <TriangleAlert aria-hidden="true" />
        </span>
        Pengumuman Penting
      </div>
      <p className="alert-card__text">{text}</p>
    </div>
  );
}
