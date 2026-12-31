import { query } from "./db";
import type { Settings } from "./types";
import { DEFAULT_PANEL_THEME, normalizePanelTheme, type PanelTheme } from "./panel-theme";
import { DEFAULT_KABAH_LINKS, normalizeKabah } from "./kabah";
import { KHGT_SETTING_KEY, khgtFromStored, khgtStaleYears, refreshKhgtCalendar } from "./khgt";
import { DEFAULT_KHUTBAH, khutbahMinutesFromLegacy } from "./khutbah";

/** Identitas, lokasi, logo, dan QRIS bawaan dari data awal masjid (gambar di public/masjid). */
export const DEFAULT_SETTINGS: Settings = {
  mosque: {
    name: "Masjid Subulussalam Al-Khoory",
    subtitle: "Universitas Muhammadiyah Makassar",
    address: "Jl. Sultan Alauddin No. 259, Gunung Sari, Rappocini, Makassar",
    logo: "/masjid/logo.png",
  },
  location: { lat: -5.181821, lng: 119.44111, kemenagCityId: "2622", cityName: "Kota Makassar" },
  prayer: {
    source: "muhammadiyah",
    corrections: { imsak: 0, subuh: 0, terbit: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 },
    iqamahMin: { subuh: 10, dzuhur: 10, ashar: 10, maghrib: 7, isya: 10 },
    iqamahSec: { subuh: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 },
    shalatMin: { subuh: 10, dzuhur: 10, ashar: 10, maghrib: 10, isya: 10 },
    adzanSec: 180,
    doaSec: 60,
    khutbah: DEFAULT_KHUTBAH,
    manual: { active: false, times: { imsak: "", subuh: "", terbit: "", dzuhur: "", ashar: "", maghrib: "", isya: "" } },
  },
  hijriSource: "khgt",
  hijriOffset: 0,
  hijriMonths: [],
  kabah: { links: DEFAULT_KABAH_LINKS, sound: true },
  qris: { image: "/masjid/qris.jpg", bankName: "", accountNo: "", accountName: "", note: "Infaq & sedekah untuk kemakmuran masjid" },
  islamicDays: { hidden: [] },
  emergency: { active: false, text: "" },
  manualPrayer: { prayer: null, startedAt: null },
  clock: { offsetSec: 0 },
  panel: { theme: DEFAULT_PANEL_THEME },
};

export type SettingKey = keyof Settings;
export const SETTING_KEYS = Object.keys(DEFAULT_SETTINGS) as SettingKey[];

function merge<T>(base: T, value: unknown): T {
  if (value && typeof value === "object" && !Array.isArray(value) && base && typeof base === "object") {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    for (const [k, v] of Object.entries(value)) {
      out[k] = k in out ? merge(out[k], v) : v;
    }
    return out as T;
  }
  return (value === undefined ? base : value) as T;
}

export async function getSettings(): Promise<Settings> {
  const rows = await query<{ key: string; value: unknown }>("SELECT key, value FROM settings WHERE key = ANY($1)", [
    [...SETTING_KEYS, KHGT_SETTING_KEY],
  ]);
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const khgtRaw = stored[KHGT_SETTING_KEY];
  delete stored[KHGT_SETTING_KEY];
  const settings = merge(DEFAULT_SETTINGS, stored);
  settings.khgt = khgtFromStored(khgtRaw);
  // Data lama dari sebelum ada pilihan sumber memakai Kemenag. Koreksi menit yang sudah diisi disetel terhadap jadwal
  // Kemenag, jadi tetap Kemenag agar koreksi tidak terhitung dua kali; tanpa koreksi, pakai bawaan baru (Muhammadiyah).
  const storedPrayer = stored.prayer as Partial<Settings["prayer"]> | undefined;
  if (storedPrayer && !storedPrayer.source && Object.values(storedPrayer.corrections ?? {}).some((c) => Number(c) !== 0)) {
    settings.prayer.source = "kemenag";
  }
  const legacyJumat = Number((storedPrayer as { jumatMin?: unknown } | undefined)?.jumatMin);
  if (Number.isFinite(legacyJumat) && storedPrayer?.khutbah?.minutes === undefined) {
    settings.prayer.khutbah = {
      ...settings.prayer.khutbah,
      minutes: khutbahMinutesFromLegacy(legacyJumat, settings.prayer.adzanSec, settings.prayer.khutbah.shalatMin),
    };
  }
  delete (settings.prayer as { jumatMin?: unknown }).jumatMin;
  // Kalender KHGT diperbarui di latar; layar menerima kabar "settings" setelah data baru tersimpan.
  if (settings.hijriSource === "khgt" && khgtStaleYears(khgtRaw, Date.now()).length) void refreshKhgtCalendar().catch(() => {});
  // Dibaca dari data tersimpan, bukan hasil merge, agar format lama (youtubeUrl + backupUrl) tidak tertimpa link bawaan.
  settings.kabah = normalizeKabah(stored.kabah ?? DEFAULT_SETTINGS.kabah);
  return settings;
}

/**
 * Tema aplikasi untuk halaman publik dan panel. Database yang tidak terjangkau atau lambat (lebih dari 1,5 detik)
 * tidak menahan halaman; tema bawaan dipakai.
 */
export async function getPanelTheme(): Promise<PanelTheme> {
  const read = query<{ value: { theme?: unknown } | null }>("SELECT value FROM settings WHERE key = 'panel'")
    .then((rows) => normalizePanelTheme(rows[0]?.value?.theme))
    .catch(() => DEFAULT_PANEL_THEME);
  const fallback = new Promise<PanelTheme>((resolve) => setTimeout(() => resolve(DEFAULT_PANEL_THEME), 1500).unref?.());
  return Promise.race([read, fallback]);
}

export async function setSetting<K extends SettingKey>(key: K, value: Settings[K]): Promise<void> {
  await query(
    "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, JSON.stringify(value)],
  );
}

export async function getRaw<T>(key: string): Promise<T | null> {
  const rows = await query<{ value: T }>("SELECT value FROM settings WHERE key = $1", [key]);
  return rows[0]?.value ?? null;
}

export async function setRaw(key: string, value: unknown): Promise<void> {
  await query(
    "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, JSON.stringify(value)],
  );
}
