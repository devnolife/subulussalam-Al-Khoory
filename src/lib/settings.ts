import { query } from "./db";
import type { Settings } from "./types";
import { DEFAULT_PANEL_THEME, normalizePanelTheme, type PanelTheme } from "./panel-theme";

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
    corrections: { imsak: 0, subuh: 0, terbit: 0, dzuhur: 0, ashar: 0, maghrib: 0, isya: 0 },
    iqamahMin: { subuh: 10, dzuhur: 10, ashar: 10, maghrib: 7, isya: 10 },
    shalatMin: { subuh: 10, dzuhur: 10, ashar: 10, maghrib: 10, isya: 10 },
    adzanSec: 180,
    doaSec: 60,
    jumatMin: 45,
    manual: { active: false, times: { imsak: "", subuh: "", terbit: "", dzuhur: "", ashar: "", maghrib: "", isya: "" } },
  },
  hijriOffset: 0,
  hijriMonths: [],
  kabah: {
    youtubeUrl: "https://www.youtube.com/watch?v=l43w1oD0B8g",
    backupUrl: "https://www.youtube.com/watch?v=NGJ2z3cIKHI",
    sound: true,
  },
  qris: { image: "/masjid/qris.jpg", bankName: "", accountNo: "", accountName: "", note: "Infaq & sedekah untuk kemakmuran masjid" },
  emergency: { active: false, text: "" },
  manualPrayer: { prayer: null, startedAt: null },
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
    SETTING_KEYS,
  ]);
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return merge(DEFAULT_SETTINGS, stored);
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
