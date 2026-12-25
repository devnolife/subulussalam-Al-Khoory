import { listResource } from "./resources";
import { getSettings } from "./settings";
import { getTodayTomorrow } from "./prayer/service";
import { applyPrayerConfig } from "./prayer/schedule";
import { getWeather } from "./weather";
import { contentVersion } from "./realtime";
import { getFinanceSummary } from "./finance";
import { witaDateStr } from "./time";
import { clockNow } from "./clock";
import { defaultDisplay, getDisplay, publicDisplay } from "./displays";
import { keyMatches } from "./access-key";
import { liveCamera } from "./camera";
import { iceServers } from "./ice";
import { resolveKabahLive } from "./youtube-status";
import { kabahForDisplay } from "./kabah";
import type {
  Announcement,
  BoardMember,
  CameraInfo,
  DisplayId,
  DisplayState,
  Ied,
  Jumat,
  Kajian,
  PlaylistItem,
  Slide,
  Speaker,
  SpeakerCard,
  Tarawih,
  Verse,
} from "./types";

/** Ayat/hadits berganti harian, deterministik berdasarkan tanggal. */
function verseOfDay(verses: Verse[], today: string): Verse | null {
  if (!verses.length) return null;
  const dayNumber = Math.floor(Date.parse(today) / 86_400_000);
  return verses[dayNumber % verses.length];
}

/** Data pembicara bila terhubung (nama terbaru + foto), atau nama yang diketik manual. */
function speakerCard(speakers: Map<number, Speaker>, id: number | null, fallback: string): SpeakerCard | null {
  const s = id !== null ? speakers.get(id) : undefined;
  if (s) return { name: s.name, profile: s.profile, photo: s.photo || null };
  return fallback ? { name: fallback, profile: "", photo: null } : null;
}

/**
 * Data lengkap untuk satu layar TV. Siaran kamera hanya disertakan bila `key` cocok dengan kunci layar
 * (atau untuk pratinjau pengurus yang login), agar gambar kamera tidak bisa dibuka siapa saja yang mengetahui alamat layar.
 */
export async function getDisplayState(
  tv: DisplayId = 1,
  access: { key?: string | null; trusted?: boolean } = {},
): Promise<DisplayState> {
  const [settings, record] = await Promise.all([getSettings(), getDisplay(tv)]);
  // Jam masjid (jam server + koreksi Pengaturan) dipakai layar untuk jam, tanggal, dan jadwal adzan.
  const real = Date.now();
  const now = clockNow(settings.clock, real);
  const today = witaDateStr(now);
  const [kabahLive, playlist, announcements, kajian, jumat, verses, slides, finance, prayerRaw, weather, speakerList, board, tarawih, ied] =
    await Promise.all([
      resolveKabahLive(settings.kabah.links),
      listResource<PlaylistItem>("playlist", `WHERE display_id = ${tv}`),
      listResource<Announcement>("announcements", `WHERE active AND (ends_at IS NULL OR ends_at >= '${today}'::date)`),
      listResource<Kajian>("kajian", `WHERE active AND (recurrence <> 'once' OR date IS NULL OR date >= '${today}'::date)`),
      listResource<Jumat>("jumat", `WHERE date >= '${today}'::date`),
      listResource<Verse>("verses", "WHERE active"),
      listResource<Slide>("slides", "WHERE active"),
      getFinanceSummary(today),
      getTodayTomorrow(today, settings.location, settings.prayer.source),
      getWeather(settings.location.lat, settings.location.lng),
      listResource<Speaker>("speakers"),
      listResource<BoardMember>("board_members", "WHERE active"),
      listResource<Tarawih>("tarawih", `WHERE date >= '${today}'::date`),
      listResource<Ied>("ied", `WHERE date >= '${today}'::date`),
    ]);
  const speakers = new Map(speakerList.map((s) => [s.id, s]));
  const live = liveCamera();
  const allowed = !!record && (access.trusted || keyMatches(record.accessKey, access.key));
  const camera: CameraInfo | null = live && allowed ? { session: live.id, audio: live.audio, iceServers: iceServers(real) } : null;
  return {
    settings: { ...settings, kabah: kabahForDisplay(settings.kabah, kabahLive) },
    display: record ? publicDisplay(record) : defaultDisplay(tv),
    camera,
    playlist,
    announcements,
    kajian: kajian.map((k) => ({ ...k, presenter: speakerCard(speakers, k.speakerId, k.speaker) })),
    jumat: jumat.slice(0, 4).map((j) => ({ ...j, khatibCard: speakerCard(speakers, j.khatibSpeakerId, j.khatib) })),
    board,
    tarawih: tarawih.slice(0, 10).map((t) => ({ ...t, presenter: speakerCard(speakers, t.speakerId, t.speaker) })),
    ied,
    finance,
    verse: verseOfDay(verses, today),
    slides,
    prayer: { today: applyPrayerConfig(prayerRaw.today, settings.prayer), tomorrow: applyPrayerConfig(prayerRaw.tomorrow, settings.prayer) },
    weather,
    serverTime: now,
    kabahLive,
    version: contentVersion(),
  };
}
