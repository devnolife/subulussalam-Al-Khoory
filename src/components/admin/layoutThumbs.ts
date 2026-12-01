import type { LayoutSlot, SlideLayouts } from "@/lib/layouts";

/**
 * Sketsa 160×90 tiap layout slide untuk kartu pilihan di panel pengurus (sama dengan prototipe design-new.md).
 * Hasilnya markup SVG dari angka dan warna tetap, jadi aman dipasang dengan dangerouslySetInnerHTML.
 */
const N = {
  bg: "#f6f1e6",
  card: "#ffffff",
  line: "#e6d3ad",
  gold: "#c9a66b",
  soft: "#efe3c8",
  dark: "#8a6630",
  light: "#f2d9a6",
  ink: "#7a5726",
  green: "#2f7d5b",
  red: "#b4533c",
};

/** Kartu bergaris. */
const box = (x: number, y: number, w: number, h: number, fill = N.card, r = 3, stroke: string | null = N.line) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="1"` : ""}/>`;
/** Garis teks. */
const bar = (x: number, y: number, w: number, fill = N.soft, h = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>`;
const dot = (cx: number, cy: number, r: number, fill: string) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
/** Blok emas tua (banner aktif). */
const dark = (x: number, y: number, w: number, h: number, r = 5) => box(x, y, w, h, N.dark, r, null);
function arch(x: number, y: number, w: number, h: number, fill = N.card, strokeWidth = 1.2) {
  const a = w * 0.45;
  return `<path d="M${x} ${y + h}V${y + a}C${x} ${y + a * 0.45} ${x + w * 0.3} ${y + a * 0.2} ${x + w / 2} ${y}C${x + w * 0.7} ${y + a * 0.2} ${x + w} ${y + a * 0.45} ${x + w} ${y + a}V${y + h}Z" fill="${fill}" stroke="${N.gold}" stroke-width="${strokeWidth}"/>`;
}
/** Medalion bintang delapan. */
const star = (x: number, y: number, r: number) =>
  `<g transform="translate(${x} ${y})"><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" fill="${N.gold}"/><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" fill="${N.gold}" transform="rotate(45)"/><circle r="${r * 0.72}" fill="#fffaf0"/></g>`;
const arches = (count: number, w: number, gap: number, inner: (x: number) => string) =>
  Array.from({ length: count }, (_, i) => {
    const x = (160 - (count * w + (count - 1) * gap)) / 2 + i * (w + gap);
    return arch(x, 10, w, 70) + inner(x);
  }).join("");
function donut(cx: number, cy: number, r: number) {
  const parts: [number, string][] = [
    [0.38, N.ink],
    [0.28, N.gold],
    [0.2, "#d9bd84"],
    [0.14, N.soft],
  ];
  const c = 2 * Math.PI * r;
  let offset = 0;
  return parts
    .map(([share, color]) => {
      const s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="11" stroke-dasharray="${(share * c).toFixed(1)} ${c.toFixed(1)}" stroke-dashoffset="${(-offset * c).toFixed(1)}" transform="rotate(-90 ${cx} ${cy})"/>`;
      offset += share;
      return s;
    })
    .join("");
}

const PHOTO = "#d9c9a6";
const VIDEO = "#1d2433";

/** Foto masjid: langit, kubah, dan menara. */
const mosque = (x: number, y: number, w: number, h: number) =>
  box(x, y, w, h, PHOTO, 0, null) +
  `<path d="M${x + w / 2 - 14} ${y + h}v-10a14 14 0 0 1 28 0v10z" fill="#b8a27a"/>` +
  box(x + w / 2 - 24, y + h - 20, 4, 20, "#b8a27a", 1, null) +
  box(x + w / 2 + 20, y + h - 20, 4, 20, "#b8a27a", 1, null);
/** Gambar poster: matahari dan bukit. */
const pic = (x: number, y: number, w: number, h: number) =>
  box(x, y, w, h, "#f3ead8", 3, null) +
  dot(x + w * 0.72, y + h * 0.3, Math.min(w, h) * 0.1, N.light) +
  `<path d="M${x} ${y + h}L${x + w * 0.35} ${y + h * 0.45}L${x + w * 0.6} ${y + h * 0.75}L${x + w * 0.75} ${y + h * 0.6}L${x + w} ${y + h}Z" fill="${N.gold}" opacity="0.6"/>`;
const play = (cx: number, cy: number) => `<path d="M${cx - 4} ${cy - 6}l10 6-10 6z" fill="#fff" opacity="0.85"/>`;
const live = (x: number, y: number) => box(x, y, 14, 6, N.red, 2, null);
const diamond = (cx: number, cy: number, size: number, fill: string, stroke?: string) =>
  `<rect x="${cx - size / 2}" y="${cy - size / 2}" width="${size}" height="${size}" fill="${fill}"${stroke ? ` stroke="${stroke}"` : ""} transform="rotate(45 ${cx} ${cy})"/>`;
/** Kode QR: tiga penanda sudut dan beberapa titik. */
function qr(x: number, y: number, size: number) {
  const c = size / 7;
  const finder = (fx: number, fy: number) =>
    `<rect x="${fx}" y="${fy}" width="${c * 2}" height="${c * 2}" fill="none" stroke="${N.ink}" stroke-width="${c * 0.5}"/>`;
  const dots = [
    [3, 1],
    [4, 3],
    [3, 4],
    [5, 5],
    [1, 4],
    [4, 5.6],
    [5.6, 3.6],
  ]
    .map(([i, j]) => `<rect x="${x + c * 0.5 + i * c * 0.9}" y="${y + c * 0.5 + j * c * 0.9}" width="${c * 0.7}" height="${c * 0.7}" fill="${N.ink}"/>`)
    .join("");
  return (
    box(x, y, size, size, "#fff", 2, N.line) +
    finder(x + c * 0.6, y + c * 0.6) +
    finder(x + size - c * 2.6, y + c * 0.6) +
    finder(x + c * 0.6, y + size - c * 2.6) +
    dots
  );
}
function hex(cx: number, cy: number, r: number) {
  const pts = Array.from({ length: 6 }, (_, i) => {
    const t = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
  }).join(" ");
  return `<polygon points="${pts}" fill="${N.gold}"/>` + dot(cx, cy, r * 0.72, N.soft);
}
/** Tujuh bingkai waktu sholat sebaris; yang keempat adalah waktu berikutnya. */
const prayerRow = (y: number) =>
  Array.from({ length: 7 }, (_, i) => (i === 3 ? dark(9 + i * 20.6, y, 18, 12, 2) : box(9 + i * 20.6, y, 18, 12, N.card, 2))).join("");

const KAJIAN = {
  poster: () =>
    box(12, 8, 136, 74, N.card, 6, N.gold) +
    box(16, 12, 78, 66, "#f3ead8", 4, null) +
    bar(22, 20, 36, N.gold) +
    bar(22, 28, 62, N.ink, 5) +
    bar(22, 37, 50, N.ink, 5) +
    bar(22, 50, 40) +
    bar(22, 62, 46) +
    [20, 36, 52, 66].map((y) => bar(100, y, 40) + bar(100, y + 6, 28, N.soft, 2)).join(""),
  mihrab: () =>
    arch(28, 6, 104, 78) +
    star(80, 24, 5) +
    bar(56, 36, 48, N.ink, 5) +
    bar(64, 45, 32) +
    `<path d="M38 60H122" stroke="${N.line}" stroke-width="1"/>` +
    [42, 70, 98].map((x) => dot(x + 3, 68, 3, N.soft) + bar(x + 8, 66, 14) + bar(x + 8, 71, 10, N.soft, 2)).join(""),
  undangan: () =>
    box(12, 8, 136, 74, "#fffaf0", 6, N.gold) +
    dark(16, 12, 40, 66) +
    bar(26, 22, 20, N.light) +
    box(26, 30, 20, 16, "#fff", 2, null) +
    bar(24, 52, 24, N.light) +
    bar(28, 62, 16, N.light, 2) +
    bar(64, 22, 30, N.gold) +
    bar(64, 30, 70, N.ink, 5) +
    bar(64, 40, 50) +
    [52, 61, 70].map((y) => dot(67, y + 1.5, 3, N.soft) + bar(74, y, 50)).join(""),
  agenda: () =>
    [0, 1, 2, 3]
      .map((i) => {
        const y = 8 + i * 19.5;
        return box(14, y, 132, 16, N.card, 4) + dark(17, y + 2, 12, 12, 2) + bar(34, y + 4, 62, N.ink) + bar(34, y + 10, 40) + box(122, y + 5, 20, 6, N.soft, 3, null);
      })
      .join(""),
};

const THUMBS: { [K in LayoutSlot]: Record<SlideLayouts[K], () => string> } = {
  beranda: {
    foto: () =>
      mosque(0, 0, 160, 48) +
      bar(14, 40, 58, N.ink, 5) +
      `<path d="M10 50H150" stroke="${N.gold}" stroke-width="0.8"/>` +
      bar(34, 57, 24, N.soft, 3) +
      bar(62, 54, 60, N.gold, 9) +
      prayerRow(70),
    jam: () =>
      bar(44, 7, 72, N.ink, 5) +
      `<path d="M10 17H150" stroke="${N.gold}" stroke-width="0.8"/>` +
      bar(50, 24, 60, N.soft, 3) +
      bar(26, 32, 108, N.gold, 22) +
      diamond(80, 61, 6, N.gold) +
      prayerRow(70),
    mihrab: () =>
      arch(8, 6, 54, 80, PHOTO, 2.4) +
      `<path d="M27 86v-10a8 8 0 0 1 16 0v10z" fill="#b8a27a"/>` +
      bar(72, 8, 70, N.ink, 5) +
      bar(90, 19, 34, N.soft, 3) +
      bar(82, 25, 50, N.gold, 10) +
      [0, 1, 2, 3]
        .map((r) =>
          [70, 112]
            .map((x, c) => {
              if (r === 3 && c === 1) return "";
              const y = 40 + r * 11.5;
              return r === 1 && c === 0 ? dark(x, y, 38, 9, 2) : box(x, y, 38, 9, N.card, 2);
            })
            .join(""),
        )
        .join(""),
  },
  kabah: {
    bingkai: () => bar(48, 7, 64, N.ink, 5) + box(24, 17, 112, 64, VIDEO, 4, N.gold) + live(30, 22) + play(80, 49),
    penuh: () => box(8, 6, 144, 80, VIDEO, 5, N.gold) + live(14, 11) + play(80, 46),
    mihrab: () => arch(32, 4, 96, 84, VIDEO, 2.4) + bar(62, 26, 36, N.gold, 4) + box(40, 40, 80, 44, "#2b3a55", 2, null) + play(80, 62),
  },
  slides: {
    bingkai: () =>
      bar(44, 7, 72, N.ink, 5) +
      box(24, 17, 112, 60, "#fff", 4, N.gold) +
      pic(27, 20, 106, 54) +
      [70, 80, 90].map((x, i) => diamond(x, 84, 5, i === 1 ? N.dark : "none", N.gold)).join(""),
    penuh: () =>
      box(8, 6, 144, 80, "#fff", 5, N.gold) + pic(10, 8, 140, 76) + box(10, 68, 140, 16, N.dark, 0, null) + bar(16, 74, 64, "#fff", 4) + bar(118, 75, 24, N.light, 2),
    keterangan: () =>
      box(12, 8, 136, 74, N.card, 6, N.gold) +
      pic(16, 12, 78, 66) +
      bar(100, 16, 30, N.gold) +
      bar(100, 24, 40, N.ink, 5) +
      bar(100, 32, 34, N.ink, 5) +
      `<path d="M100 43H140" stroke="${N.line}"/>` +
      box(100, 50, 16, 14, "#f3ead8", 2, N.line) +
      bar(119, 52, 22) +
      bar(119, 58, 16),
  },
  kajian: KAJIAN,
  jumat: { undangan: KAJIAN.undangan, mihrab: KAJIAN.mihrab, agenda: KAJIAN.agenda },
  ayat: {
    mihrab: () =>
      arch(28, 6, 104, 80) + star(80, 22, 5) + bar(46, 36, 68, N.ink, 4) + bar(54, 44, 52, N.ink, 4) + bar(50, 56, 60) + bar(58, 62, 44) + bar(68, 72, 24, N.gold),
    bingkai: () =>
      box(10, 8, 140, 74, "#fffaf0", 6, N.gold) +
      star(80, 19, 5) +
      bar(32, 30, 96, N.ink, 4) +
      bar(44, 38, 72, N.ink, 4) +
      diamond(80, 48, 5, N.gold) +
      bar(30, 56, 100) +
      bar(40, 62, 80) +
      bar(66, 71, 28, N.gold),
    mushaf: () =>
      box(10, 6, 140, 80, N.dark, 6, null) +
      box(14, 9, 66, 74, "#fffaf0", 3, null) +
      box(80, 9, 66, 74, "#fffaf0", 3, null) +
      `<path d="M80 10V82" stroke="${N.gold}" stroke-width="1.5"/>` +
      bar(22, 18, 24, N.gold) +
      [28, 35, 42, 49, 56].map((y) => bar(22, y, 50)).join("") +
      bar(22, 66, 26, N.gold) +
      star(113, 20, 5) +
      [32, 42, 52, 62].map((y) => bar(88, y, 50, N.ink, 4)).join(""),
  },
  qris: {
    undangan: () =>
      box(12, 8, 136, 74, "#fffaf0", 6, N.gold) +
      qr(18, 16, 48) +
      bar(74, 16, 30, N.gold) +
      bar(74, 24, 60, N.ink, 5) +
      [36, 45, 54].map((y) => dot(77, y + 1.5, 2.5, N.dark) + bar(83, y, 50)).join("") +
      bar(74, 66, 56, N.gold, 5),
    fokus: () =>
      bar(46, 6, 68, N.ink, 5) + bar(56, 14, 48, N.soft, 2) + qr(58, 20, 44) + dark(22, 70, 116, 12, 6) + bar(30, 74, 22, N.light) + bar(58, 73, 46, "#fff", 5),
    mihrab: () =>
      arch(30, 4, 100, 84) +
      star(80, 15, 4) +
      qr(64, 24, 32) +
      `<path d="M40 64H120" stroke="${N.line}"/>` +
      dot(46, 74, 3, N.soft) +
      bar(52, 72, 28, N.gold, 4) +
      dot(88, 74, 3, N.soft) +
      bar(94, 72, 24),
  },
  pengumuman: {
    sorotan: () =>
      bar(56, 6, 48, N.ink, 5) +
      box(14, 16, 132, 36, N.card, 4) +
      bar(22, 23, 40, N.gold) +
      bar(22, 31, 110, N.ink, 4) +
      bar(22, 39, 90, N.ink, 4) +
      [56, 71].map((y) => box(14, y, 132, 13, N.card, 4) + bar(22, y + 3, 30, N.gold, 2.5) + bar(22, y + 8, 96, N.soft, 2)).join(""),
    daftar: () =>
      bar(56, 5, 48, N.ink, 4) +
      [0, 1, 2, 3, 4]
        .map((i) => {
          const y = 13 + i * 15;
          return box(14, y, 132, 12, N.card, 3) + diamond(21, y + 6, 6, N.dark) + bar(30, y + 2.5, 40, N.gold, 2.5) + bar(30, y + 7, 96, N.soft, 2);
        })
        .join(""),
    papan: () =>
      box(14, 6, 132, 78, "#fffaf0", 6, N.gold) +
      bar(60, 12, 40, N.gold) +
      bar(34, 21, 92, N.ink, 6) +
      diamond(80, 34, 5, N.gold) +
      [42, 51, 60].map((y) => bar(28, y, 104, N.ink, 4)).join("") +
      [70, 80, 90].map((x, i) => diamond(x, 75, 5, i === 0 ? N.dark : "none", N.gold)).join(""),
  },
  pengurus: {
    heksagon: () =>
      bar(56, 6, 48, N.ink, 5) + [24, 61, 98, 135].map((x) => hex(x, 38, 15) + bar(x - 12, 60, 24, N.gold) + bar(x - 9, 67, 18, N.soft, 2)).join(""),
    kartu: () =>
      bar(56, 5, 48, N.ink, 4) +
      [0, 1, 2, 3]
        .map((r) =>
          [14, 82]
            .map((x) => {
              const y = 14 + r * 18;
              return (
                box(x, y, 64, 15, N.card, 4) +
                dot(x + 9, y + 7.5, 5, N.soft) +
                `<circle cx="${x + 9}" cy="${y + 7.5}" r="5" fill="none" stroke="${N.gold}"/>` +
                bar(x + 18, y + 4, 34, N.ink) +
                bar(x + 18, y + 9, 22, N.gold, 2)
              );
            })
            .join(""),
        )
        .join(""),
    bagan: () =>
      bar(56, 4, 48, N.ink, 4) +
      dark(50, 11, 60, 18, 5) +
      dot(60, 20, 5, N.soft) +
      bar(69, 16, 32, "#fff", 3) +
      bar(69, 22, 22, N.light, 2) +
      `<path d="M80 29V35M26 35H134M26 35V39M62 35V39M98 35V39M134 35V39" stroke="${N.gold}" fill="none"/>` +
      [0, 1]
        .map((r) =>
          [12, 48, 84, 120]
            .map(
              (x) =>
                box(x, 39 + r * 24, 28, 21, N.card, 3) +
                dot(x + 14, 45 + r * 24, 3.5, N.soft) +
                bar(x + 5, 51 + r * 24, 18, N.ink, 2.5) +
                bar(x + 7, 55.5 + r * 24, 14, N.gold, 2),
            )
            .join(""),
        )
        .join(""),
  },
  ramadhan: {
    sorotan: () =>
      bar(52, 5, 56, N.ink, 4) +
      dark(14, 14, 82, 70, 6) +
      bar(22, 22, 30, N.light, 2) +
      bar(22, 29, 46, "#fff", 6) +
      box(22, 44, 32, 22, "#fffaf0", 3, null) +
      box(58, 44, 32, 22, "#fffaf0", 3, null) +
      bar(26, 52, 22, N.ink, 6) +
      bar(62, 52, 22, N.dark, 6) +
      bar(22, 72, 50, N.light, 2) +
      [14, 50].map((y) => box(100, y, 46, 32, N.card, 4) + bar(105, y + 6, 30, N.gold, 2.5) + bar(105, y + 13, 34) + bar(105, y + 20, 26)).join(""),
    mihrab: () =>
      arch(28, 4, 104, 84) +
      star(80, 18, 5) +
      bar(60, 30, 40, N.ink, 5) +
      bar(48, 44, 26, N.gold, 9) +
      `<path d="M80 43V54" stroke="${N.line}"/>` +
      bar(86, 44, 26, N.ink, 9) +
      `<path d="M38 64H122" stroke="${N.line}"/>` +
      [44, 72, 100].map((x) => dot(x + 3, 74, 3, N.soft) + bar(x + 8, 72, 14)).join(""),
    jadwal: () =>
      bar(48, 5, 64, N.ink, 4) +
      bar(56, 12, 48, N.soft, 2) +
      [14, 60, 106]
        .map(
          (x, i) =>
            (i === 1 ? dark(x, 20, 40, 46, 4) : box(x, 20, 40, 46, N.card, 4)) +
            star(x + 20, 32, 5) +
            bar(x + 10, 44, 20, i === 1 ? N.light : N.soft, 2.5) +
            bar(x + 6, 51, 28, i === 1 ? "#fff" : N.ink, 7),
        )
        .join("") +
      dark(14, 74, 132, 9, 4.5),
  },
  kas: {
    ringkasan: () =>
      dark(14, 6, 132, 24, 6) +
      star(27, 18, 6) +
      bar(38, 12, 22, N.light, 2) +
      bar(38, 19, 50, "#fff", 5) +
      bar(112, 12, 26, N.light, 2) +
      bar(112, 20, 26, N.light, 2) +
      ([
        [14, N.green],
        [82, N.red],
      ] as const)
        .map(
          ([x, c]) =>
            box(x, 36, 64, 48, N.card, 4) +
            dot(x + 7, 43, 3, c) +
            bar(x + 13, 42, 22, N.ink) +
            bar(x + 44, 42, 15, c) +
            [52, 60, 68, 76].map((y) => bar(x + 5, y, 30) + bar(x + 44, y, 15)).join(""),
        )
        .join(""),
    arus: () =>
      box(14, 6, 38, 18, N.card, 4) +
      box(61, 6, 38, 18, N.card, 4) +
      dark(108, 6, 38, 18, 4) +
      dot(56.5, 15, 3, N.line) +
      dot(103.5, 15, 3, N.line) +
      bar(19, 15, 26, N.ink) +
      bar(66, 15, 26, N.ink) +
      bar(113, 15, 26, "#fff") +
      ([
        [14, N.green, [52, 34, 20]],
        [82, N.red, [56, 22, 12]],
      ] as const)
        .map(
          ([x, c, widths]) =>
            box(x, 30, 64, 40, N.card, 4) +
            bar(x + 5, 35, 30, N.ink) +
            widths.map((w, i) => bar(x + 5, 44 + i * 8, 54) + bar(x + 5, 47 + i * 8, w, c, 2)).join(""),
        )
        .join("") +
      dark(14, 75, 132, 9, 4.5),
    mihrab: () =>
      arch(20, 22, 34, 42) +
      arch(62, 8, 36, 56) +
      arch(106, 22, 34, 42) +
      star(37, 40, 4) +
      star(80, 28, 5) +
      star(123, 40, 4) +
      bar(28, 52, 18, N.gold) +
      bar(68, 46, 24, N.gold) +
      bar(114, 52, 18, N.gold) +
      [18, 61, 104].map((x) => box(x, 70, 38, 14, N.card, 4) + bar(x + 5, 76, 26, N.ink)).join(""),
    papan: () =>
      box(12, 4, 136, 82, "#fffaf0", 6, N.gold) +
      bar(62, 10, 36, N.ink, 4) +
      `<path d="M80 22V58" stroke="${N.line}"/>` +
      [18, 86]
        .map(
          (x) =>
            [24, 31, 38, 45]
              .map(
                (y) =>
                  `<path d="M${x} ${y}H${x + 56}" stroke="${N.gold}" stroke-dasharray="1.5 2"/>` + bar(x, y - 2, 18, N.ink, 2.5) + bar(x + 42, y - 2, 14, N.ink, 2.5),
              )
              .join("") + `<path d="M${x} 53H${x + 56}M${x} 55H${x + 56}" stroke="${N.gold}"/>`,
        )
        .join("") +
      dark(18, 62, 124, 18, 5) +
      bar(24, 68, 40, N.light) +
      bar(96, 68, 38, "#fff", 5),
  },
  ziswaf: {
    mihrab: () => arches(4, 30, 5, (x) => star(x + 15, 32, 4.5) + bar(x + 7, 48, 16) + bar(x + 5, 60, 20, N.gold)),
    ringkasan: () =>
      dark(14, 10, 132, 26, 6) +
      star(28, 23, 6) +
      bar(40, 17, 28, N.light) +
      bar(40, 25, 60, "#fff", 5) +
      [
        [14, 42],
        [82, 42],
        [14, 64],
        [82, 64],
      ]
        .map(([x, y]) => box(x, y, 64, 18, N.card, 4) + star(x + 9, y + 9, 4) + bar(x + 18, y + 5, 22) + bar(x + 18, y + 11, 30, N.gold))
        .join(""),
    proporsi: () =>
      [100, 72, 46, 22]
        .map((w, i) => {
          const y = 10 + i * 19.5;
          return box(14, y, 132, 16, N.card, 4) + bar(20, y + 4, 30) + bar(118, y + 4, 22) + bar(20, y + 10, w, N.gold);
        })
        .join(""),
    diagram: () =>
      donut(46, 45, 22) +
      [N.ink, N.gold, "#d9bd84", N.soft]
        .map((c, i) => {
          const y = 14 + i * 17;
          return box(84, y, 62, 13, N.card, 3) + dot(90, y + 6.5, 2.5, c) + bar(96, y + 5, 30);
        })
        .join(""),
  },
  donatur: {
    daftar: () =>
      [0, 1, 2, 3]
        .map((i) =>
          [14, 82]
            .map((x) => {
              const y = 8 + i * 19.5;
              return box(x, y, 64, 16, N.card, 4) + star(x + 9, y + 8, 4) + bar(x + 18, y + 4, 34, N.ink) + bar(x + 18, y + 10, 22, N.gold);
            })
            .join(""),
        )
        .join(""),
    ringkasan: () =>
      dark(14, 6, 132, 24, 6) +
      star(28, 18, 6) +
      bar(40, 12, 30, N.light, 2) +
      bar(40, 19, 52, "#fff", 5) +
      bar(118, 15, 20, N.light, 4) +
      [0, 1, 2]
        .map((i) =>
          [14, 82]
            .map((x) => {
              const y = 36 + i * 17;
              return box(x, y, 64, 14, N.card, 4) + star(x + 9, y + 7, 3.5) + bar(x + 18, y + 3, 28, N.ink) + bar(x + 18, y + 9, 20, N.gold);
            })
            .join(""),
        )
        .join(""),
    mihrab: () => arches(4, 30, 5, (x) => star(x + 15, 32, 5.5) + bar(x + 6, 46, 18, N.ink) + bar(x + 9, 54, 12, N.soft) + bar(x + 7, 64, 16, N.gold)),
    prasasti: () =>
      box(10, 4, 140, 82, "#fffaf0", 6, N.gold) +
      bar(64, 10, 32, N.ink, 5) +
      bar(70, 18, 20) +
      `<path d="M80 30V80" stroke="${N.line}"/>` +
      [30, 43, 56, 69]
        .map(
          (y, i) =>
            (i ? `<path d="M18 ${y}H142" stroke="${N.line}" stroke-dasharray="2 2"/>` : "") +
            bar(30, y + 4, 36, N.ink) +
            bar(40, y + 9, 16, N.gold) +
            bar(94, y + 4, 36, N.ink) +
            bar(104, y + 9, 16, N.gold),
        )
        .join(""),
  },
  haribesar: {
    daftar: () =>
      [0, 1, 2, 3, 4]
        .map((i) => {
          const y = 6 + i * 16;
          const next = i === 0;
          return (
            (next ? dark(14, y, 132, 13, 4) : box(14, y, 132, 13, N.card, 4)) +
            box(16, y + 2, 9, 9, next ? "#fffaf0" : N.dark, 2, null) +
            bar(30, y + 3, 40, next ? "#fff" : N.ink) +
            bar(30, y + 8, 56, next ? N.light : N.soft, 2) +
            box(124, y + 4, 18, 5, next ? N.light : N.soft, 2.5, null)
          );
        })
        .join(""),
    sorotan: () =>
      dark(14, 6, 132, 46, 6) +
      box(26, 16, 20, 18, "#fff", 2, null) +
      bar(24, 39, 24, N.light) +
      `<path d="M58 14V44" stroke="${N.light}" stroke-opacity="0.5"/>` +
      bar(66, 16, 30, N.light, 2) +
      bar(66, 23, 56, "#fff", 5) +
      bar(66, 34, 40, N.light) +
      [0, 1, 2, 3]
        .map((i) => box(14 + i * 33.5, 58, 30, 24, N.card, 4) + bar(18 + i * 33.5, 63, 20, N.ink) + bar(18 + i * 33.5, 69, 16) + box(18 + i * 33.5, 75, 14, 4, N.soft, 2, null))
        .join(""),
    linimasa: () =>
      `<path d="M10 45H150" stroke="${N.gold}" stroke-width="1.5"/>` +
      [0, 1, 2, 3, 4]
        .map((i) => {
          const x = 22 + i * 29;
          const up = i % 2 === 0;
          const y = up ? 10 : 54;
          return (
            (i === 0 ? dark(x - 14, y, 28, 26, 4) : box(x - 14, y, 28, 26, N.card, 4)) +
            bar(x - 9, y + 7, 18, i === 0 ? "#fff" : N.ink) +
            bar(x - 9, y + 14, 14, i === 0 ? N.light : N.soft) +
            `<path d="M${x} ${up ? 36 : 54}V45" stroke="${N.gold}"/>` +
            (i === 0 ? star(x, 45, 4) : `<rect x="${x - 3}" y="42" width="6" height="6" fill="${N.gold}" transform="rotate(45 ${x} 45)"/>`)
          );
        })
        .join(""),
    mihrab: () =>
      arches(4, 30, 5, (x) => star(x + 15, 32, 5.5) + bar(x + 7, 46, 16, N.gold) + bar(x + 5, 56, 20, N.ink) + bar(x + 7, 66, 16) + box(x + 8, 72, 14, 4, N.soft, 2, null)),
  },
};

export function layoutThumb<K extends LayoutSlot>(slot: K, layout: SlideLayouts[K]): string {
  return `<rect width="160" height="90" fill="${N.bg}"/>${THUMBS[slot][layout]()}`;
}
