/**
 * Tema aplikasi (panel pengurus, login, portal, simulasi). Hanya kanvas berubah: kartu krem, emas,
 * hijau/merah, dan huruf tetap sama di semua tema (design-new.md §2.4).
 */
export const PANEL_THEMES = ["navy", "zamrud", "malam", "marun"] as const;
export type PanelTheme = (typeof PANEL_THEMES)[number];
export const DEFAULT_PANEL_THEME: PanelTheme = "navy";

/** Warna kanvas: awal gradien save bar (`navy`), gradien kanvas (`dark → deep`), dan teks redup di atasnya (`onCanvas`). */
export type PanelPalette = { navy: string; dark: string; deep: string; onCanvas: string };

export const PANEL_THEME_OPTIONS: Record<PanelTheme, { name: string; desc: string; palette: PanelPalette }> = {
  navy: {
    name: "Navy",
    desc: "Bawaan: biru navy seperti pita teks berjalan",
    palette: { navy: "#0e3a8a", dark: "#0a2a66", deep: "#071d4a", onCanvas: "#c9d5ee" },
  },
  zamrud: {
    name: "Zamrud",
    desc: "Hijau zamrud, serasi dengan tema TV Zamrud",
    palette: { navy: "#0f5c45", dark: "#0a4535", deep: "#052a20", onCanvas: "#c4e3d5" },
  },
  malam: {
    name: "Malam",
    desc: "Biru gelap yang tenang untuk ruang redup",
    palette: { navy: "#1b2d52", dark: "#111c35", deep: "#080e1d", onCanvas: "#bcc7dc" },
  },
  marun: {
    name: "Marun",
    desc: "Merah marun, serasi dengan tema TV Marun",
    palette: { navy: "#7a1f2b", dark: "#5c1721", deep: "#380c13", onCanvas: "#f0d3d7" },
  },
};

export function normalizePanelTheme(value: unknown): PanelTheme {
  return PANEL_THEMES.find((t) => t === value) ?? DEFAULT_PANEL_THEME;
}

/**
 * Variabel CSS untuk akar `.adm`: token panel (admin.css) dan token Tailwind (`bg-navy-dark`, `text-on-navy`).
 * Dipasang sebagai style inline agar menimpa nilai bawaan di `.adm`.
 */
export function panelThemeVars(theme: PanelTheme): Record<string, string> {
  const p = PANEL_THEME_OPTIONS[theme].palette;
  return {
    "--navy": p.navy,
    "--navy-dark": p.dark,
    "--navy-deep": p.deep,
    "--on-navy": p.onCanvas,
    "--color-navy": p.navy,
    "--color-navy-dark": p.dark,
    "--color-navy-deep": p.deep,
    "--color-on-navy": p.onCanvas,
  };
}
