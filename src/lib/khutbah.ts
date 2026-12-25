import type { DisplayState, KhutbahScreen } from "./types";
import type { PrayerPhase } from "./prayer/schedule";
import { contentAvailability } from "./playlist";

export const KHUTBAH_TITLE_MAX = 80;
export const KHUTBAH_TEXT_MAX = 300;

/** Pengaturan tampilan khutbah yang berlaku pada fase ini, atau null di luar khutbah dan sholat Jum'at. */
export function khutbahScreen(phase: PrayerPhase, state: DisplayState): KhutbahScreen | null {
  return phase.kind === "shalat" && phase.isJumat ? (state.settings.prayer.khutbah ?? null) : null;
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
