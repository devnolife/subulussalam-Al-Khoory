import type { DisplayState, KhutbahScreen } from "./types";
import type { PrayerPhase } from "./prayer/schedule";
import { contentAvailability } from "./playlist";

export const KHUTBAH_TITLE_MAX = 80;
export const KHUTBAH_TEXT_MAX = 300;
export const KHUTBAH_MIN_RANGE = { min: 5, max: 120 } as const;
export const JUMAT_SHALAT_MIN_RANGE = { min: 1, max: 60 } as const;

/** Bersama adzan 3 menit, totalnya 45 menit seperti lama layar Jum'at sebelum diatur terpisah. */
export const DEFAULT_KHUTBAH: KhutbahScreen = { mode: "khutbah", title: "", text: "", module: "jumat", minutes: 30, shalatMin: 12 };

/**
 * Data lama menyimpan satu lama layar Jum'at (`jumatMin`, sejak adzan mulai) untuk khutbah dan sholat sekaligus.
 * Lama tampilan khutbah diturunkan darinya agar urutan layar tetap berakhir pada waktu yang sama.
 */
export function khutbahMinutesFromLegacy(jumatMin: number, adzanSec: number, shalatMin = DEFAULT_KHUTBAH.shalatMin): number {
  const minutes = Math.round(jumatMin - adzanSec / 60 - shalatMin);
  return Math.min(KHUTBAH_MIN_RANGE.max, Math.max(KHUTBAH_MIN_RANGE.min, minutes));
}

/** Pengaturan tampilan khutbah yang berlaku pada fase ini, atau null di luar khutbah Jum'at. */
export function khutbahScreen(phase: PrayerPhase, state: DisplayState): KhutbahScreen | null {
  return phase.kind === "shalat" && phase.khutbah ? (state.settings.prayer.khutbah ?? null) : null;
}

/** Mode yang menampilkan konten biasa, bukan layar khutbah gelap. */
export function showsContent(khutbah: KhutbahScreen | null): boolean {
  return khutbah?.mode === "slide" || khutbah?.mode === "biasa";
}

/**
 * Data layar selama khutbah bermode `slide` atau `biasa`. Suara Live Ka'bah dimatikan agar tidak mengganggu khutbah;
 * suara siaran kamera masjid tetap mengikuti pengaturannya. Mode `slide` menahan satu slide, atau Beranda bila slide
 * pilihan tidak punya isi.
 */
export function khutbahState(state: DisplayState, khutbah: KhutbahScreen, now: number): DisplayState {
  const settings = {
    ...state.settings,
    kabah: { ...state.settings.kabah, sound: false },
  };
  if (khutbah.mode !== "slide") return { ...state, settings };
  const type = contentAvailability(state, now)[khutbah.module] ? khutbah.module : "beranda";
  return {
    ...state,
    settings,
    display: { ...state.display, override: { type, until: null } },
  };
}
