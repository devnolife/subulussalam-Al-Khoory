/** Ukuran desain layar TV (16:9). */
export const DESIGN_WIDTH = 1920;
export const DESIGN_HEIGHT = 1080;
const W = DESIGN_WIDTH;
const H = DESIGN_HEIGHT;
/**
 * Rentang rasio layar yang diisi penuh: dari 4:3 sampai ultrawide (2560×1080, 3440×1440). Di luar rentang ini
 * (mis. monitor 5:4 atau 32:9) kanvas berhenti melebar/meninggi agar tata letak tetap proporsional, dan sisa
 * layar diisi warna latar tema.
 */
const MIN_RATIO = 4 / 3;
const MAX_RATIO = 2.4;

export type Canvas = { width: number; height: number; scale: number };

/**
 * Kanvas mengikuti rasio layar: tinggi tetap 1080 di layar yang lebih lebar dari 16:9, lebar tetap 1920 di layar
 * yang lebih tinggi (mis. 16:10). Tata letak menempel ke tepi kanvas, jadi layar terisi penuh tanpa huruf yang
 * melar; di layar 16:9 hasilnya sama persis dengan desain 1920×1080.
 */
export function fitCanvas(viewWidth: number, viewHeight: number): Canvas {
  if (!(viewWidth > 0 && viewHeight > 0)) return { width: W, height: H, scale: 1 };
  const ratio = Math.min(MAX_RATIO, Math.max(MIN_RATIO, viewWidth / viewHeight));
  const width = ratio >= W / H ? Math.round(H * ratio) : W;
  const height = ratio >= W / H ? H : Math.round(W / ratio);
  return { width, height, scale: Math.min(viewWidth / width, viewHeight / height) };
}
