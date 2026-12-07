"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Clock3,
  Landmark,
  MapPin,
  Mic2,
  Radio,
  UserRound,
  Volume2,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import type { DisplayJumat, DisplayKajian, DisplayState } from "@/lib/types";
import { ANNOUNCEMENT_COUNT, type SlideLayouts } from "@/lib/layouts";
import { formatDateStr, monthLabel, shortMonthLabel, witaDateStr, witaToMs } from "@/lib/time";
import { HIJRI_MONTHS, hijriCalendar, hijriParts } from "@/lib/hijri";
import { kabahSources, type KabahSource } from "@/lib/kabah";
import { WEEKDAYS, arrangeKajian, kajianScheduleLabel, kajianTimeLabel, weekdayOf, type ArrangedKajian } from "@/lib/kajian";
import {
  Arch,
  FitText,
  Frame,
  KgFact,
  KgJenis,
  Medallion,
  OrnamentRule,
  SisaPill,
  SlideTitle,
  archPath,
  countdownLabel,
} from "./ornaments";
import { usePager } from "./ui";
import { loadYouTubeApi, type YouTubeApi, type YouTubePlayer } from "./youtubeApi";

type P = { state: DisplayState };

const STREAM_START_TIMEOUT_MS = 30_000;
const STREAM_RETRY_MS = 5 * 60_000;
const UNMUTE_CHECK_MS = 1_500;

/**
 * Browser menahan suara sampai ada klik, sentuhan, atau tombol di halaman ini.
 * Disimpan per halaman agar percobaan yang pasti gagal tidak membuat video tersendat tiap rotasi.
 */
let soundBlocked = false;

const DAY_MS = 86_400_000;

/** Selisih hari kalender antara dua tanggal "YYYY-MM-DD". */
function daysBetween(from: string, to: string): number {
  return Math.round((witaToMs(to, "12:00") - witaToMs(from, "12:00")) / DAY_MS);
}

function hijriLabel(date: string, state: DisplayState): string {
  const h = hijriParts(witaToMs(date, "12:00"), hijriCalendar(state.settings));
  return `${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year} H`;
}

/** Ukuran bingkai video layout mihrab: lengkung di atas, video 16:9 di bawah judul. */
const VIDEO_ARCH = { width: 1180, height: 814, arch: 230 };
const VIDEO_ARCH_PATH = archPath(0, 0, VIDEO_ARCH.width, VIDEO_ARCH.height, VIDEO_ARCH.arch, 22);

/**
 * Bingkai video emas: 16:9 di bawah judul (bingkai), selebar panel (penuh), atau di dalam lengkung mihrab.
 * `children` selalu berada di posisi yang sama agar elemen video (mis. siaran kamera) tidak dipasang ulang
 * saat layout diganti di tengah siaran.
 */
export function VideoSlide({
  title,
  layout = "bingkai",
  children,
}: {
  title: string;
  layout?: SlideLayouts["kabah"];
  children: ReactNode;
}) {
  const mihrab = layout === "mihrab";
  return (
    <div className={`video video--${layout}`}>
      {layout === "bingkai" ? <SlideTitle title={title} /> : <h2 className="sr-only">{title}</h2>}
      <div className="video__frame" style={mihrab ? { clipPath: `path("${VIDEO_ARCH_PATH}")` } : undefined}>
        {mihrab && (
          <p className="video__apex" aria-hidden="true">
            {title}
          </p>
        )}
        {children}
        {mihrab && (
          <svg className="video__arch" viewBox={`0 0 ${VIDEO_ARCH.width} ${VIDEO_ARCH.height}`} aria-hidden="true">
            <path d={VIDEO_ARCH_PATH} fill="none" stroke="#c9a66b" strokeWidth="24" />
            <path
              d={archPath(18, 18, VIDEO_ARCH.width - 36, VIDEO_ARCH.height - 36, VIDEO_ARCH.arch - 11, 8)}
              fill="none"
              stroke="#f2d9a6"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
          </svg>
        )}
      </div>
    </div>
  );
}

/** Keterangan di dalam bingkai video saat siaran belum atau tidak dapat diputar. */
export function StreamNotice({ title, icon: Icon = Radio, children }: { title: string; icon?: LucideIcon; children: ReactNode }) {
  return (
    <div className="stream-notice">
      <span className="stream-notice__icon">
        <Icon strokeWidth={1.8} aria-hidden="true" />
      </span>
      <p className="stream-notice__title">{title}</p>
      <p className="stream-notice__text">{children}</p>
    </div>
  );
}

/** Lencana LIVE + lokasi siaran di pojok kiri atas video. */
export function LiveBadges({ place }: { place: string }) {
  return (
    <div className="live-badges">
      <span className="live-badge live-badge--live">
        <span className="live-badge__dot" />
        LIVE
      </span>
      <span className="live-badge">
        <MapPin aria-hidden="true" />
        {place}
      </span>
    </div>
  );
}

/** Ajakan menekan layar saat browser menahan suara video. */
export function SoundHint() {
  return (
    <p role="status" className="sound-tap">
      <VolumeX aria-hidden="true" />
      Tekan layar atau tombol apa saja untuk menyalakan suara
    </p>
  );
}

/** Judul dan lencana untuk link tanpa judul: siaran langsung Masjidil Haram. */
export const KABAH_TITLE = "Live Ka'bah Masjidil Haram";
const KABAH_PLACE = "Masjidil Haram, Makkah";

/** Giliran link yang sedang diputar; `index` -1 = semua link gagal. `play` naik tiap ganti giliran. */
type StreamTurn = { index: number; failed: number[]; play: number };

/** Link berikutnya setelah giliran ini (kembali ke awal setelah link terakhir), melewati link yang sudah gagal. */
function nextTurn(turn: StreamTurn, count: number, failedNow: boolean): StreamTurn {
  const failed = failedNow ? [...turn.failed, turn.index] : turn.failed;
  for (let step = 1; step <= count; step++) {
    const index = (turn.index + step) % count;
    if (!failed.includes(index)) return { index, failed, play: turn.play + 1 };
  }
  return { index: -1, failed, play: turn.play + 1 };
}

/**
 * Memutar link YouTube berurutan. Link yang error atau tidak mulai dalam 30 detik dilewati sampai layar
 * mencoba lagi; video biasa yang selesai diganti link berikutnya, sedangkan siaran langsung terus diputar.
 * Video selalu mulai senyap agar autoplay diizinkan, lalu suara dinyalakan bila pengaturan mengizinkan.
 */
function LiveStream({ sources, sound, layout }: { sources: KabahSource[]; sound: boolean; layout: SlideLayouts["kabah"] }) {
  const [turn, setTurn] = useState<StreamTurn>({ index: 0, failed: [], play: 0 });
  const [needsTap, setNeedsTap] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const count = sources.length;
  const source = turn.index >= 0 ? sources[turn.index] : undefined;
  const src = source?.src;
  const title = source?.title || KABAH_TITLE;
  const playlist = source?.kind === "playlist";
  const play = turn.play;

  useEffect(() => {
    if (src) return;
    const retry = setTimeout(() => setTurn((t) => ({ index: 0, failed: [], play: t.play + 1 })), STREAM_RETRY_MS);
    return () => clearTimeout(retry);
  }, [src]);

  useEffect(() => {
    const container = host.current;
    if (!src || !container) return;
    // Dibuat manual, bukan lewat JSX, karena player.destroy() ikut menghapus iframe dari DOM.
    const iframe = document.createElement("iframe");
    iframe.src = `${src}&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`;
    iframe.title = title;
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.className = "video__media";
    container.appendChild(iframe);
    container.dataset.sound = sound ? "pending" : "off";

    let active = true;
    let started = false;
    let player: YouTubePlayer | undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const advance = (failed: boolean) => {
      if (!active) return;
      active = false;
      setTurn((t) => nextTurn(t, count, failed));
    };
    const holdSound = () => {
      soundBlocked = true;
      player?.mute();
      player?.playVideo();
      container.dataset.sound = "blocked";
      setNeedsTap(true);
    };
    const enableSound = (YT: YouTubeApi) => {
      if (!active || !player) return;
      player.unMute();
      player.playVideo();
      // Browser yang menolak suara akan menjeda video, jadi cek hasilnya lalu kembali senyap bila gagal.
      timers.push(
        setTimeout(() => {
          if (!active || !player) return;
          if (player.getPlayerState?.() === YT.PlayerState.PAUSED || player.isMuted?.()) return holdSound();
          soundBlocked = false;
          container.dataset.sound = "on";
          setNeedsTap(false);
        }, UNMUTE_CHECK_MS),
      );
    };

    let api: YouTubeApi | undefined;
    const onActivate = () => {
      if (sound && started && api && container.dataset.sound === "blocked") enableSound(api);
    };
    window.addEventListener("pointerdown", onActivate);
    window.addEventListener("keydown", onActivate);

    loadYouTubeApi()
      .then((YT) => {
        if (!active) return;
        api = YT;
        player = new YT.Player(iframe, {
          events: {
            onStateChange: (e) => {
              if (e.data === YT.PlayerState.ENDED) {
                // Playlist memicu ENDED di akhir tiap video; pindah link hanya setelah video terakhir.
                const list = player?.getPlaylist?.();
                const at = player?.getPlaylistIndex?.() ?? -1;
                if (playlist && list && at >= 0 && at < list.length - 1) return;
                return advance(false);
              }
              if (e.data !== YT.PlayerState.PLAYING || started) return;
              started = true;
              if (!sound) return;
              if (soundBlocked && !navigator.userActivation?.hasBeenActive) holdSound();
              else enableSound(YT);
            },
            onAutoplayBlocked: () => {
              if (sound && started) holdSound();
            },
            onError: () => advance(true),
          },
        });
        timers.push(
          setTimeout(() => {
            if (!started && player?.getPlayerState?.() !== YT.PlayerState.PLAYING) advance(true);
          }, STREAM_START_TIMEOUT_MS),
        );
      })
      // YouTube tidak terjangkau (internet putus): jangan biarkan bingkai video kosong, lewati link ini.
      .catch(() => advance(true));

    return () => {
      active = false;
      timers.forEach(clearTimeout);
      window.removeEventListener("pointerdown", onActivate);
      window.removeEventListener("keydown", onActivate);
      player?.destroy();
      iframe.remove();
    };
    // `play` memutar ulang link yang sama, mis. satu-satunya video yang baru selesai.
  }, [src, sound, title, count, play, playlist]);

  if (!src) {
    return (
      <VideoSlide title={KABAH_TITLE} layout={layout}>
        <StreamNotice title="Siaran belum tersedia">
          {count > 1 ? "Semua link YouTube" : "Link YouTube"} di Pengaturan tidak dapat diputar. Layar akan mencoba lagi secara
          otomatis.
        </StreamNotice>
      </VideoSlide>
    );
  }
  return (
    <VideoSlide title={title} layout={layout}>
      <div ref={host} className="video__host" />
      {/* Penangkap ketukan: mencegah klik menjeda video dan menjadikannya interaksi halaman untuk menyalakan suara. */}
      <div className="video__shield" aria-hidden="true" />
      {!source?.title && <LiveBadges place={KABAH_PLACE} />}
      {sound && needsTap && <SoundHint />}
    </VideoSlide>
  );
}

export function KabahPanel({ state }: P) {
  // Suara harus diizinkan di Pengaturan Live Ka'bah dan di pengaturan layar TV ini.
  const sound = state.settings.kabah.sound && state.display.sound;
  const sources = kabahSources(state.settings.kabah, state.kabahLive);
  const layout = state.display.layouts.kabah;
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("preview")) {
    return (
      <VideoSlide title={sources[0]?.title || KABAH_TITLE} layout={layout}>
        <StreamNotice title={sources[0]?.title || "Live Ka'bah"}>
          Video YouTube hanya diputar di layar TV agar pratinjau di HP hemat kuota.
        </StreamNotice>
      </VideoSlide>
    );
  }
  if (!sources.length) {
    return (
      <VideoSlide title={KABAH_TITLE} layout={layout}>
        <StreamNotice title="Live Ka'bah">Belum ada link YouTube. Tambahkan di Pengaturan › Live Ka&apos;bah pada panel pengurus.</StreamNotice>
      </VideoSlide>
    );
  }
  return <LiveStream key={sources.map((x) => `${x.src}|${x.title}`).join(" ")} sources={sources} sound={sound} layout={layout} />;
}

/** Gambar utuh; sisa ruang diisi versi buram dan pudar dari gambar yang sama di atas warna kartu. */
function PosterImage({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="poster-image">
      <div className="poster-image__bg" style={{ backgroundImage: `url(${JSON.stringify(src)})` }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- Poster unggahan pengurus. */}
      <img className="poster-image__fg" src={src} alt={alt} />
    </div>
  );
}

export function SlidesPanel({ state, perSlideSec }: P & { perSlideSec: number }) {
  const slides = state.slides;
  const [i, setI] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setI((v) => (v + 1) % Math.max(1, slides.length)), perSlideSec * 1000);
    return () => clearInterval(iv);
  }, [slides.length, perSlideSec]);
  const index = i % Math.max(1, slides.length);
  const slide = slides[index];
  if (!slide) return null;
  const layout = state.display.layouts.slides;
  const caption = slide.caption || "Poster Kegiatan";
  const poster = <PosterImage key={slide.id} src={slide.image} alt={slide.caption || "Poster kegiatan masjid"} />;
  const dots = slides.length > 1 && (
    <ol className="slide-poster__dots" aria-label={`Poster ${index + 1} dari ${slides.length}`}>
      {slides.map((s, n) => (
        <li key={s.id} className={n === index ? "is-active" : undefined} />
      ))}
    </ol>
  );

  if (layout === "penuh") {
    return (
      <div className="slide-full">
        <h2 className="sr-only">{caption}</h2>
        <div className="slide-full__frame">
          {poster}
          {(slide.caption || dots) && (
            <div className="slide-full__band">
              {slide.caption ? <FitText className="slide-full__caption" text={slide.caption} max={44} min={28} /> : <span />}
              {dots}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (layout === "keterangan") {
    const next = slides.length > 1 ? slides[(index + 1) % slides.length] : null;
    return (
      <div className="kegiatan slide-info">
        <div className="kegiatan__card">
          <div className="kegiatan__poster">{poster}</div>
          <div className="slide-info__text">
            <KgJenis start>{slides.length > 1 ? `Poster ${index + 1} dari ${slides.length}` : "Poster kegiatan"}</KgJenis>
            <h2 key={slide.id} className="slide-info__title clamp-4 page-in">
              {caption}
            </h2>
            <OrnamentRule />
            {next && (
              <div className="slide-info__next">
                <span className="slide-info__label">Berikutnya</span>
                <div className="slide-info__row">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Poster unggahan pengurus. */}
                  <img className="slide-info__thumb" src={next.image} alt="" />
                  <span className="slide-info__caption clamp-3">{next.caption || "Poster kegiatan"}</span>
                </div>
              </div>
            )}
            {dots}
          </div>
        </div>
        <span className="kegiatan__ornament kegiatan__ornament--left" aria-hidden="true" />
        <span className="kegiatan__ornament kegiatan__ornament--right" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="slide-poster">
      <FitText as="h2" className="slide-title slide-title--fit" text={caption} max={54} min={34} />
      <div className="slide-poster__frame">{poster}</div>
      {dots}
    </div>
  );
}

type Kajian = ArrangedKajian<DisplayKajian>;

/** Layout agenda memuat hingga empat kajian dalam satu halaman; layout lain menampilkan tiga kajian terdekat, satu per halaman. */
export function kajianPages(state: DisplayState, now: number): number {
  if (state.display.layouts.kajian === "agenda") return 1;
  return Math.max(1, Math.min(3, arrangeKajian(state.kajian, now).length));
}

const kajianKind = (k: Kajian) => (k.recurrence === "weekly" ? "Kajian rutin" : "Kajian");

/** Kata Arab di medalion menurut isi kajian: Al-Qur'an, dzikir, atau ilmu. */
function kajianArab(k: Kajian): string {
  if (/(tahsin|tahfi[dz]|tilawah|tajwid|qur'?an|iqro)/i.test(k.title)) return "قرآن";
  if (/(dzikir|zikir|do'?a\b)/i.test(k.title)) return "ذكر";
  return "علم";
}

/** "Ahad, 12 Juli 2026" untuk kajian sekali atau pertemuan rutin berikutnya. */
const kajianDateLabel = (k: Kajian) => (k.nextDate ? `${WEEKDAYS[weekdayOf(k.nextDate)]}, ${formatDateStr(k.nextDate)}` : "");

function KajianSisa({ k, now }: { k: Kajian; now: number }) {
  return k.nextDate ? <SisaPill days={daysBetween(witaDateStr(now), k.nextDate)} /> : null;
}

/** Layout mihrab: lengkung besar berisi judul dan pemateri, fakta tanggal, waktu, dan tempat di bawah. */
function KajianMihrab({ k, now }: { k: Kajian; now: number }) {
  const when = kajianTimeLabel(k);
  return (
    <div className="kg-center page-in">
      <Arch width={1180} height={812} arch={230} className="kg-mihrab">
        <Medallion size={118} arab={kajianArab(k)} />
        <KgJenis>{kajianKind(k)}</KgJenis>
        <div className="kg-mihrab__main">
          <h3 className="kg-mihrab__judul clamp-3">{k.title}</h3>
          {k.presenter && (
            <>
              <span className="kg-mihrab__bersama">Bersama</span>
              <span className="kg-mihrab__pembicara clamp-2">{k.presenter.name}</span>
            </>
          )}
        </div>
        <div className="kg-facts">
          <KgFact icon={CalendarDays} kind="tanggal" label={k.nextDate ? "Tanggal" : "Jadwal"} extra={<KajianSisa k={k} now={now} />}>
            {kajianDateLabel(k) || kajianScheduleLabel(k) || "Kajian rutin"}
          </KgFact>
          {when && (
            <KgFact icon={Clock3} kind="waktu" label="Waktu">
              {when}
            </KgFact>
          )}
          {k.location && (
            <KgFact icon={MapPin} kind="tempat" label="Tempat">
              {k.location}
            </KgFact>
          )}
        </div>
      </Arch>
    </div>
  );
}

function PosterCalendarIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="8" style={{ fill: "var(--icon-bg)" }} />
      <rect x="10" y="13" width="28" height="25" rx="3" fill="none" style={{ stroke: "var(--icon-ink)" }} strokeWidth="3" />
      <path d="M10 20h28M17 9v7M31 9v7" style={{ stroke: "var(--icon-ink)" }} strokeWidth="3" />
      <path d="M16 26h4v4h-4zM22 26h4v4h-4zM28 26h4v4h-4z" style={{ fill: "var(--icon-ink)" }} />
    </svg>
  );
}

function PosterMosqueIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="8" style={{ fill: "var(--icon-bg)" }} />
      <path
        d="M12 38V26h24v12zM16 26c0-7 16-7 16 0zM23 13h2v6h-2zM9 38V18h3v20zM36 38V18h3v20z"
        style={{ fill: "var(--icon-ink)" }}
      />
    </svg>
  );
}

/** Poster otomatis untuk kajian tanpa gambar latar. */
function KajianAutoPoster({ k }: { k: Kajian }) {
  const when = kajianTimeLabel(k);
  return (
    <div className="poster">
      <div className="poster__jenis">{kajianKind(k)}</div>
      <div className="poster__judul">{k.title}</div>
      {k.presenter && (
        <>
          <div className="poster__bersama">Bersama :</div>
          <div className="poster__pembicara">{k.presenter.name}</div>
        </>
      )}
      <div className="poster__row">
        <PosterCalendarIcon />
        <div>
          <strong>{kajianDateLabel(k) || kajianScheduleLabel(k) || "Kajian rutin"}</strong>
          {when && <span className="poster__waktu">{when}</span>}
        </div>
      </div>
      {k.location && (
        <div className="poster__row">
          <PosterMosqueIcon />
          <div>
            <span className="poster__lokasi">{k.location}</span>
          </div>
        </div>
      )}
    </div>
  );
}

/** Layout poster: gambar latar kajian (atau poster otomatis) di kiri, rincian di kanan. */
function KajianPoster({ k }: { k: Kajian }) {
  const when = kajianTimeLabel(k);
  return (
    <div className="kegiatan page-in">
      <div className="kegiatan__card">
        <div className="kegiatan__poster">
          {k.banner ? <PosterImage src={k.banner} alt={k.title} /> : <KajianAutoPoster k={k} />}
        </div>
        <dl className="kegiatan__detail">
          <div>
            <dt>Tema kajian:</dt>
            <dd className="kegiatan__tema">{k.title}</dd>
          </div>
          {k.presenter && (
            <div>
              <dt>Pemateri:</dt>
              <dd className="clamp-2">{k.presenter.name}</dd>
            </div>
          )}
          <div>
            <dt>{k.nextDate ? "Tanggal:" : "Jadwal:"}</dt>
            <dd>{k.nextDate ? formatDateStr(k.nextDate) : kajianScheduleLabel(k) || "Rutin"}</dd>
          </div>
          {when && (
            <div>
              <dt>Waktu:</dt>
              <dd className="clamp-2">{when}</dd>
            </div>
          )}
        </dl>
      </div>
      <span className="kegiatan__ornament kegiatan__ornament--left" aria-hidden="true" />
      <span className="kegiatan__ornament kegiatan__ornament--right" aria-hidden="true" />
    </div>
  );
}

function KajianInvite({ k, state, now }: { k: Kajian; state: DisplayState; now: number }) {
  const date = k.nextDate;
  const left = date ? daysBetween(witaDateStr(now), date) : null;
  const when = kajianTimeLabel(k);
  const schedule = date ? `${WEEKDAYS[weekdayOf(date)]}, ${formatDateStr(date)}` : k.schedule;
  return (
    <div className="kg-inv page-in">
      {k.banner ? (
        <div className="kg-inv__poster">
          <PosterImage src={k.banner} alt="" />
        </div>
      ) : (
        <div className="kg-inv__date">
          {date && left !== null ? (
            <>
              <SisaPill days={left} />
              <span className="kg-inv__hari">{WEEKDAYS[weekdayOf(date)]}</span>
              <span className="kg-inv__tgl">{date.slice(8, 10)}</span>
              <span className="kg-inv__bulan">{monthLabel(date)}</span>
              <OrnamentRule />
              <span className="kg-inv__hijri">{hijriLabel(date, state)}</span>
            </>
          ) : (
            <>
              <Medallion size={170} arab="مجلس العلم" />
              <span className="kg-inv__bulan clamp-2">{k.schedule || "Kajian rutin"}</span>
            </>
          )}
        </div>
      )}
      <div className="kg-inv__info">
        <KgJenis start>{kajianKind(k)}</KgJenis>
        <h3 className="kg-inv__judul clamp-3">{k.title}</h3>
        {k.recurrence === "weekly" && <p className="kg-inv__tema clamp-2">{kajianScheduleLabel(k)}</p>}
        <OrnamentRule />
        <div className="kg-inv__facts">
          {k.banner && schedule && (
            <KgFact icon={Clock3} label="Jadwal">
              {schedule}
              {left !== null && left <= 1 ? ` (${countdownLabel(left)})` : ""}
            </KgFact>
          )}
          {k.presenter && (
            <KgFact icon={UserRound} photo={k.presenter.photo} label="Pemateri">
              {k.presenter.name}
            </KgFact>
          )}
          {when && (
            <KgFact icon={Clock3} label="Waktu">
              {when}
            </KgFact>
          )}
          {k.location && (
            <KgFact icon={MapPin} label="Tempat">
              {k.location}
            </KgFact>
          )}
        </div>
      </div>
    </div>
  );
}

function KajianAgenda({ items, now }: { items: Kajian[]; now: number }) {
  const lega = items.length <= 3;
  const today = witaDateStr(now);
  return (
    <div className={`kg-agenda page-in${lega ? " kg-agenda--lega" : ""}`}>
      <SlideTitle title="Agenda Kajian" subtitle="Kajian dan kegiatan terdekat" />
      <ol className="kg-agenda__list">
        {items.map((k) => {
          const date = k.nextDate;
          const meta = [k.presenter?.name, [date ? WEEKDAYS[weekdayOf(date)] : k.schedule, kajianTimeLabel(k)].filter(Boolean).join(", ")]
            .filter(Boolean)
            .join("  •  ");
          return (
            <li key={k.id} className="kg-row">
              {date ? (
                <span className="kg-row__date">
                  <span className="kg-row__tgl">{Number(date.slice(8, 10))}</span>
                  <span className="kg-row__bulan">{shortMonthLabel(date)}</span>
                </span>
              ) : (
                <span className="kg-row__date kg-row__date--rutin">
                  <Medallion size={lega ? 136 : 104} arab="مجلس" />
                </span>
              )}
              <span className="kg-row__text">
                <span className="kg-row__jenis">{kajianKind(k)}</span>
                <FitText className="kg-row__judul" text={k.title} max={lega ? 46 : 38} min={30} />
                {meta && <span className="kg-row__meta">{meta}</span>}
              </span>
              {date ? <SisaPill days={daysBetween(today, date)} /> : <span className="sisa-pill">Rutin</span>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function KajianPanel({ state, now, perPageSec }: P & { now: number; perPageSec: number }) {
  const layout = state.display.layouts.kajian;
  const list = arrangeKajian(state.kajian, now);
  const page = usePager(kajianPages(state, now), perPageSec);
  if (!list.length) return null;
  if (layout === "agenda") return <KajianAgenda items={list.slice(0, 4)} now={now} />;
  const k = list[page % list.length];
  if (layout === "mihrab") return <KajianMihrab key={k.id} k={k} now={now} />;
  if (layout === "poster") return <KajianPoster key={k.id} k={k} />;
  return <KajianInvite key={k.id} k={k} state={state} now={now} />;
}

const jumatKhatib = (j: DisplayJumat) => j.khatibCard?.name || j.khatib;

/** Layout mihrab: tema khutbah dan khatib di lengkung besar, tanggal, imam, dan muazin di bawah. */
function JumatMihrab({ j, now }: { j: DisplayJumat; now: number }) {
  const khatib = jumatKhatib(j);
  const left = Math.max(0, daysBetween(witaDateStr(now), j.date));
  return (
    <div className="kg-center page-in">
      <Arch width={1180} height={812} arch={230} className="kg-mihrab">
        <Medallion size={118} arab="جمعة" />
        <KgJenis>{j.theme ? "Tema khutbah Jum'at" : "Sholat Jum'at"}</KgJenis>
        <div className="kg-mihrab__main">
          <h3 className="kg-mihrab__judul clamp-3">{j.theme || "Petugas Sholat Jum'at"}</h3>
          {khatib && (
            <>
              <span className="kg-mihrab__bersama">Khatib</span>
              <span className="kg-mihrab__pembicara clamp-2">{khatib}</span>
            </>
          )}
        </div>
        <div className="kg-facts">
          <KgFact icon={CalendarDays} kind="tanggal" label="Tanggal" extra={<SisaPill days={left} />}>
            Jum&apos;at, {formatDateStr(j.date)}
          </KgFact>
          {j.imam && (
            <KgFact icon={UserRound} kind="imam" label="Imam">
              {j.imam}
            </KgFact>
          )}
          {j.muadzin && (
            <KgFact icon={Volume2} kind="muazin" label="Muazin">
              {j.muadzin}
            </KgFact>
          )}
        </div>
      </Arch>
    </div>
  );
}

/** Layout agenda: petugas hingga empat Jum'at terdekat. */
function JumatAgenda({ items, state, now }: { items: DisplayJumat[]; state: DisplayState; now: number }) {
  const lega = items.length <= 3;
  const today = witaDateStr(now);
  return (
    <div className={`kg-agenda page-in${lega ? " kg-agenda--lega" : ""}`}>
      <SlideTitle title="Petugas Sholat Jum'at" subtitle="Jum'at terdekat" />
      <ol className="kg-agenda__list">
        {items.map((j) => {
          const khatib = jumatKhatib(j);
          const meta = [j.imam && `Imam ${j.imam}`, j.muadzin && `Muazin ${j.muadzin}`].filter(Boolean).join("  •  ");
          return (
            <li key={j.id} className="kg-row">
              <span className="kg-row__date">
                <span className="kg-row__tgl">{Number(j.date.slice(8, 10))}</span>
                <span className="kg-row__bulan">{shortMonthLabel(j.date)}</span>
              </span>
              <span className="kg-row__text">
                <span className="kg-row__jenis">{j.theme || hijriLabel(j.date, state)}</span>
                <FitText className="kg-row__judul" text={khatib ? `Khatib: ${khatib}` : "Khatib belum diisi"} max={lega ? 46 : 38} min={30} />
                {meta && <span className="kg-row__meta">{meta}</span>}
              </span>
              <SisaPill days={Math.max(0, daysBetween(today, j.date))} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function JumatPanel({ state, now }: P & { now: number }) {
  const [next, ...rest] = state.jumat;
  if (!next) return null;
  const layout = state.display.layouts.jumat;
  if (layout === "mihrab") return <JumatMihrab j={next} now={now} />;
  if (layout === "agenda") return <JumatAgenda items={state.jumat.slice(0, 4)} state={state} now={now} />;
  const left = Math.max(0, daysBetween(witaDateStr(now), next.date));
  const khatib = next.khatibCard?.name ?? next.khatib;
  return (
    <div className="kg-inv">
      <div className="kg-inv__date">
        <SisaPill days={left} />
        <span className="kg-inv__hari">Jum&apos;at</span>
        <span className="kg-inv__tgl">{next.date.slice(8, 10)}</span>
        <span className="kg-inv__bulan">{monthLabel(next.date)}</span>
        <OrnamentRule />
        <span className="kg-inv__hijri">{hijriLabel(next.date, state)}</span>
      </div>
      <div className="kg-inv__info">
        <KgJenis start>{next.theme ? "Tema khutbah Jum'at" : "Sholat Jum'at"}</KgJenis>
        <h3 className="kg-inv__judul clamp-2">{next.theme || "Petugas Sholat Jum'at"}</h3>
        <OrnamentRule />
        <div className="kg-inv__facts kg-inv__facts--labeled">
          {khatib && (
            <KgFact icon={Mic2} photo={next.khatibCard?.photo} label="Khatib">
              {khatib}
            </KgFact>
          )}
          {next.imam && (
            <KgFact icon={UserRound} label="Imam">
              {next.imam}
            </KgFact>
          )}
          {next.muadzin && (
            <KgFact icon={Volume2} label="Muazin">
              {next.muadzin}
            </KgFact>
          )}
        </div>
        {rest.length > 0 && (
          <div className="kg-next">
            <span className="kg-next__title">Jum&apos;at berikutnya</span>
            {rest.slice(0, 2).map((j) => (
              <span key={j.id} className="kg-next__row">
                <b>{formatDateStr(j.date)}</b>, {j.khatibCard?.name || j.khatib || "khatib belum diisi"}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const isHadith = (source: string) => /\b(HR|hadits|hadis|riwayat)\b/i.test(source);

export function AyatPanel({ state }: P) {
  const v = state.verse;
  if (!v) return null;
  const arabic = v.arabic.length > 160 ? "s" : v.arabic.length > 90 ? "m" : "l";
  const translation = v.translation.length > 220 ? "s" : v.translation.length > 130 ? "m" : "l";
  const layout = state.display.layouts.ayat;
  const hadith = isHadith(v.source);

  if (layout === "bingkai") {
    return (
      <div className="kg-center">
        <Frame width={1300} height={780} radius={30} spike={28} border={9} className="verse-frame">
          <div className="verse-frame__body">
            <Medallion size={104} arab={hadith ? "حديث" : "آية"} />
            <div className="verse__main">
              <h2 className="sr-only">Renungan hari ini</h2>
              <p className={`verse__arab verse__arab--${arabic}`} lang="ar" dir="rtl">
                {v.arabic}
              </p>
              <OrnamentRule />
              <p className={`verse__arti verse__arti--${translation}`}>&ldquo;{v.translation}&rdquo;</p>
              {v.source && <span className="verse__sumber">{v.source}</span>}
            </div>
          </div>
        </Frame>
      </div>
    );
  }

  if (layout === "mushaf") {
    return (
      <div className="kg-center">
        <h2 className="sr-only">Renungan hari ini</h2>
        <div className="mushaf">
          <div className="mushaf__page mushaf__page--arti">
            <KgJenis>{hadith ? "Terjemahan hadits" : "Terjemahan"}</KgJenis>
            <p className={`verse__arti mushaf__arti--${translation}`}>&ldquo;{v.translation}&rdquo;</p>
            {v.source && <span className="verse__sumber">{v.source}</span>}
          </div>
          <div className="mushaf__page mushaf__page--arab">
            <Medallion size={96} arab={hadith ? "حديث" : "آية"} />
            <p className={`verse__arab mushaf__arab--${arabic}`} lang="ar" dir="rtl">
              {v.arabic}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="kg-center">
      <Arch width={1180} height={812} arch={230} className="verse-arch">
        <Medallion size={118} arab={isHadith(v.source) ? "حديث" : "آية"} />
        <div className="verse__main">
          <h2 className="sr-only">Renungan hari ini</h2>
          <p className={`verse__arab verse__arab--${arabic}`} lang="ar" dir="rtl">
            {v.arabic}
          </p>
          <p className={`verse__arti verse__arti--${translation}`}>&ldquo;{v.translation}&rdquo;</p>
          {v.source && <span className="verse__sumber">{v.source}</span>}
        </div>
      </Arch>
    </div>
  );
}

const QRIS_STEPS = ["Buka aplikasi bank atau dompet digital.", "Pindai kode QRIS di layar.", "Periksa nama penerima, lalu bayar."];

/** Tiga langkah membayar dalam satu baris, untuk layout QRIS tanpa nomor rekening. */
function QrisStepsRow() {
  return (
    <ol className="qris-steps-row">
      {QRIS_STEPS.map((step, i) => (
        <li key={step} className="qris__step">
          <span className="qris__num">{i + 1}</span>
          {step}
        </li>
      ))}
    </ol>
  );
}

export function QrisPanel({ state }: P) {
  const q = state.settings.qris;
  const layout = state.display.layouts.qris;
  const code = q.image && (
    // eslint-disable-next-line @next/next/no-img-element -- Gambar QRIS unggahan pengurus.
    <img src={q.image} alt="Kode QRIS untuk donasi masjid" />
  );

  if (layout === "fokus") {
    return (
      <div className={`qris-fokus${q.image ? "" : " qris-fokus--solo"}`}>
        <SlideTitle title="Infaq dan Sedekah" subtitle={q.note || "Pindai dengan aplikasi bank atau dompet digital"} />
        {code && <div className="qris__code qris-fokus__code">{code}</div>}
        {code && !q.accountNo && <QrisStepsRow />}
        {q.accountNo && (
          <div className="qris-strip">
            <Landmark aria-hidden="true" />
            <span>{q.bankName || "Rekening masjid"}</span>
            <strong>{q.accountNo}</strong>
            {q.accountName && <span>a.n. {q.accountName}</span>}
          </div>
        )}
      </div>
    );
  }

  if (layout === "mihrab") {
    return (
      <div className="kg-center">
        <Arch width={1180} height={812} arch={230} className="qris-mihrab">
          <Medallion size={100} arab="صدقة" />
          <KgJenis>Infaq dan sedekah</KgJenis>
          {code ? (
            <div className="qris__code qris-mihrab__code">{code}</div>
          ) : (
            <h3 className="kg-mihrab__judul">Donasi masjid</h3>
          )}
          {q.note && <p className="qris-mihrab__note clamp-2">{q.note}</p>}
          {code && !q.accountNo && <QrisStepsRow />}
          {q.accountNo && (
            <div className="kg-facts">
              <KgFact icon={Landmark} kind="bank" label={q.bankName || "Rekening masjid"}>
                <span className="qris-mihrab__norek">{q.accountNo}</span>
              </KgFact>
              {q.accountName && (
                <KgFact icon={UserRound} kind="an" label="Atas nama">
                  {q.accountName}
                </KgFact>
              )}
            </div>
          )}
        </Arch>
      </div>
    );
  }

  return (
    <div className={`kg-inv qris${q.image ? "" : " qris--solo"}`}>
      {q.image && (
        <div className="qris__code">
          {/* eslint-disable-next-line @next/next/no-img-element -- Gambar QRIS unggahan pengurus. */}
          <img src={q.image} alt="Kode QRIS untuk donasi masjid" />
        </div>
      )}
      <div className="kg-inv__info">
        <KgJenis start>Donasi masjid</KgJenis>
        <h3 className="kg-inv__judul">Infaq dan sedekah</h3>
        {q.note && <p className="kg-inv__tema clamp-2">{q.note}</p>}
        <OrnamentRule />
        {q.image && (
          <ol className="qris__steps">
            {QRIS_STEPS.map((step, i) => (
              <li key={step} className="qris__step">
                <span className="qris__num">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        )}
        {q.accountNo && (
          <div className="qris__account">
            <KgFact icon={Landmark} label={q.bankName || "Rekening masjid"}>
              <span className="qris__norek">{q.accountNo}</span>
            </KgFact>
            {q.accountName && <p className="qris__an">a.n. {q.accountName}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

const panelAnnouncements = (state: DisplayState) =>
  state.announcements.filter((a) => a.showPanel).slice(0, ANNOUNCEMENT_COUNT[state.display.layouts.pengumuman]);

/** Layout papan menampilkan satu pengumuman per halaman; layout lain cukup satu halaman. */
export function announcementPages(state: DisplayState): number {
  return state.display.layouts.pengumuman === "papan" ? Math.max(1, panelAnnouncements(state).length) : 1;
}

const boardBodySize = (body: string) => (body.length > 220 ? "s" : body.length > 120 ? "m" : "l");

export function PengumumanPanel({ state, perPageSec }: P & { perPageSec: number }) {
  const layout = state.display.layouts.pengumuman;
  const items = panelAnnouncements(state);
  const page = usePager(announcementPages(state), perPageSec);
  const [first, ...rest] = items;
  if (!first) return null;

  if (layout === "daftar") {
    return (
      <div className="ann">
        <SlideTitle title="Pengumuman" />
        <ol className={`ann-rows${items.length <= 3 ? " ann-rows--lega" : ""}`}>
          {items.map((a, i) => (
            <li key={a.id} className="ann-row tv-card">
              <span className="ann-row__num">{i + 1}</span>
              <div className="ann-row__text">
                {a.title && <h3 className="ann__title">{a.title}</h3>}
                <p className="ann__body clamp-2">{a.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  if (layout === "papan") {
    const a = items[page % items.length];
    return (
      <div className="ann-board-wrap">
        <article key={a.id} className="ann-board page-in">
          <KgJenis>{items.length > 1 ? `Pengumuman ${(page % items.length) + 1} dari ${items.length}` : "Pengumuman"}</KgJenis>
          {a.title && <h2 className="ann-board__title clamp-2">{a.title}</h2>}
          <OrnamentRule />
          <p className={`ann-board__body ann-board__body--${boardBodySize(a.body)}`}>{a.body}</p>
          {items.length > 1 && (
            <ol className="slide-poster__dots" aria-hidden="true">
              {items.map((x, n) => (
                <li key={x.id} className={n === page % items.length ? "is-active" : undefined} />
              ))}
            </ol>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className="ann">
      <SlideTitle title="Pengumuman" />
      <div className="ann__list">
        <article className={`ann__main tv-card${rest.length ? "" : " ann__main--solo"}`}>
          {first.title && <h3 className="ann__title">{first.title}</h3>}
          <p className={`ann__body ${rest.length ? "clamp-3" : "clamp-5"}`}>{first.body}</p>
        </article>
        {rest.map((a) => (
          <article key={a.id} className="ann__item tv-card">
            {a.title && <h3 className="ann__title">{a.title}</h3>}
            <p className="ann__body clamp-2">{a.body}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
