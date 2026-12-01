import type { ModuleType } from "./types";

/**
 * Pilihan tata letak per jenis slide di layar TV (design-new.md §20.9). Disimpan per layar.
 * Urutan mengikuti urutan modul; pilihan pertama tiap jenis adalah bawaan.
 */
export const SLIDE_LAYOUTS = {
  beranda: ["foto", "jam", "mihrab"],
  kabah: ["bingkai", "penuh", "mihrab"],
  slides: ["bingkai", "penuh", "keterangan"],
  kajian: ["undangan", "mihrab", "poster", "agenda"],
  jumat: ["undangan", "mihrab", "agenda"],
  kas: ["ringkasan", "arus", "mihrab", "papan"],
  ayat: ["mihrab", "bingkai", "mushaf"],
  qris: ["undangan", "fokus", "mihrab"],
  pengumuman: ["sorotan", "daftar", "papan"],
  haribesar: ["sorotan", "daftar", "linimasa", "mihrab"],
  ziswaf: ["ringkasan", "mihrab", "proporsi", "diagram"],
  donatur: ["daftar", "ringkasan", "mihrab", "prasasti"],
  pengurus: ["heksagon", "kartu", "bagan"],
  ramadhan: ["sorotan", "mihrab", "jadwal"],
} as const;

export type LayoutSlot = keyof typeof SLIDE_LAYOUTS;
export type SlideLayouts = { [K in LayoutSlot]: (typeof SLIDE_LAYOUTS)[K][number] };

export const LAYOUT_SLOTS = Object.keys(SLIDE_LAYOUTS) as LayoutSlot[];

export const DEFAULT_SLIDE_LAYOUTS = Object.fromEntries(
  LAYOUT_SLOTS.map((slot) => [slot, SLIDE_LAYOUTS[slot][0]]),
) as SlideLayouts;

/** Jenis slide berlayout di tiap modul; modul Donatur memuat rekap ZISWAF dan daftar donatur. */
export const MODULE_LAYOUT_SLOTS: Record<ModuleType, LayoutSlot[]> = {
  beranda: ["beranda"],
  kabah: ["kabah"],
  slides: ["slides"],
  kajian: ["kajian"],
  jumat: ["jumat"],
  kas: ["kas"],
  ayat: ["ayat"],
  qris: ["qris"],
  pengumuman: ["pengumuman"],
  haribesar: ["haribesar"],
  donatur: ["ziswaf", "donatur"],
  pengurus: ["pengurus"],
  ramadhan: ["ramadhan"],
};

type Option = { name: string; desc: string };

export const LAYOUT_SLOT_LABELS: Record<LayoutSlot, string> = {
  beranda: "Beranda",
  kabah: "Live Ka'bah & Kamera",
  slides: "Poster",
  kajian: "Jadwal Kajian",
  jumat: "Petugas Jum'at",
  kas: "Laporan Kas",
  ayat: "Ayat / Hadits",
  qris: "QRIS Donasi",
  pengumuman: "Pengumuman",
  haribesar: "Hari Besar Islam",
  ziswaf: "ZISWAF",
  donatur: "Donatur",
  pengurus: "Pengurus Masjid",
  ramadhan: "Ramadhan & Hari Raya",
};

export const LAYOUT_OPTIONS: { [K in LayoutSlot]: Record<SlideLayouts[K], Option> } = {
  beranda: {
    foto: { name: "Foto masjid", desc: "Foto masjid lebar, jam, dan jadwal sholat sebaris" },
    jam: { name: "Jam besar", desc: "Tanpa foto: nama masjid dan jam besar di tengah" },
    mihrab: { name: "Mihrab", desc: "Foto dalam lengkung mihrab di kiri, jam di kanan" },
  },
  kabah: {
    bingkai: { name: "Bingkai", desc: "Judul dan bingkai emas 16:9" },
    penuh: { name: "Lebar penuh", desc: "Video memenuhi panel tanpa judul" },
    mihrab: { name: "Mihrab", desc: "Video di dalam lengkung mihrab" },
  },
  slides: {
    bingkai: { name: "Bingkai", desc: "Keterangan sebagai judul, bingkai emas 16:9" },
    penuh: { name: "Layar penuh", desc: "Poster memenuhi panel, keterangan di pita bawah" },
    keterangan: { name: "Poster + keterangan", desc: "Poster di kiri, keterangan dan poster berikutnya di kanan" },
  },
  kajian: {
    undangan: { name: "Undangan", desc: "Kalender emas Masehi & Hijriah di samping detail" },
    mihrab: { name: "Mihrab", desc: "Lengkung mihrab besar, detail di bagian bawah" },
    poster: { name: "Poster", desc: "Gambar latar kajian atau poster otomatis, detail di kanan" },
    agenda: { name: "Agenda", desc: "Hingga 4 kajian terdekat dalam satu slide" },
  },
  jumat: {
    undangan: { name: "Undangan", desc: "Kalender emas di samping tema dan petugas" },
    mihrab: { name: "Mihrab", desc: "Lengkung besar, khatib, imam, dan muazin di bawah" },
    agenda: { name: "Agenda", desc: "Petugas hingga 4 Jum'at dalam satu slide" },
  },
  kas: {
    ringkasan: { name: "Ringkasan", desc: "Banner saldo, kolom pemasukan & pengeluaran" },
    arus: { name: "Arus Kas", desc: "Pemasukan − pengeluaran = surplus, dengan batang" },
    mihrab: { name: "Mihrab", desc: "Tiga lengkung: pemasukan, saldo, pengeluaran" },
    papan: { name: "Papan Laporan", desc: "Lembar laporan bergaya buku kas" },
  },
  ayat: {
    mihrab: { name: "Mihrab", desc: "Lengkung mihrab dengan medalion" },
    bingkai: { name: "Bingkai", desc: "Bingkai emas lebar, Arab di atas terjemahan" },
    mushaf: { name: "Mushaf", desc: "Dua halaman: Arab di kanan, terjemahan di kiri" },
  },
  qris: {
    undangan: { name: "Undangan", desc: "Kode QR di samping langkah dan rekening" },
    fokus: { name: "Fokus QR", desc: "Kode QR besar di tengah, rekening di bawah" },
    mihrab: { name: "Mihrab", desc: "Kode QR di dalam lengkung mihrab" },
  },
  pengumuman: {
    sorotan: { name: "Sorotan", desc: "Satu kartu besar dan dua kartu kecil" },
    daftar: { name: "Daftar", desc: "Hingga 5 pengumuman bernomor" },
    papan: { name: "Papan", desc: "Satu pengumuman per halaman, huruf besar" },
  },
  haribesar: {
    sorotan: { name: "Sorotan", desc: "Hitung mundur besar ke hari terdekat" },
    daftar: { name: "Daftar", desc: "Tanggal Masehi & Hijriah, terdekat disorot" },
    linimasa: { name: "Linimasa", desc: "Garis waktu emas" },
    mihrab: { name: "Mihrab", desc: "Lengkung dengan tanggal Hijriah" },
  },
  ziswaf: {
    ringkasan: { name: "Ringkasan", desc: "Banner total dan kartu 2×2 dengan persen" },
    mihrab: { name: "Mihrab", desc: "Satu lengkung per jenis dana" },
    proporsi: { name: "Proporsi", desc: "Batang perbandingan, terbesar di atas" },
    diagram: { name: "Diagram", desc: "Diagram donat dengan keterangan" },
  },
  donatur: {
    daftar: { name: "Daftar", desc: "Kartu emas dua kolom, 8 donatur per halaman" },
    ringkasan: { name: "Ringkasan", desc: "Banner total donasi dan kartu, seperti ZISWAF" },
    mihrab: { name: "Mihrab", desc: "Satu lengkung per donatur, 4 per halaman" },
    prasasti: { name: "Prasasti", desc: "Papan berbingkai dengan doa berbahasa Arab" },
  },
  pengurus: {
    heksagon: { name: "Heksagon", desc: "Foto berbingkai heksagon, 4 orang per halaman" },
    kartu: { name: "Kartu", desc: "Kartu dua kolom, 8 orang per halaman" },
    bagan: { name: "Bagan", desc: "Pengurus pertama di atas, lainnya di bawahnya" },
  },
  ramadhan: {
    sorotan: { name: "Sorotan", desc: "Kartu emas utama dan kartu pendamping" },
    mihrab: { name: "Mihrab", desc: "Lengkung berisi hari puasa, imsak, dan berbuka" },
    jadwal: { name: "Jadwal", desc: "Tiga ubin sejajar: imsak, berbuka, tarawih" },
  },
};

/** Jumlah donatur per halaman menurut layout. */
export const DONOR_PAGE_SIZE: Record<SlideLayouts["donatur"], number> = { daftar: 8, ringkasan: 6, mihrab: 4, prasasti: 8 };

/** Jumlah hari besar yang tampil menurut layout. */
export const ISLAMIC_DAY_COUNT: Record<SlideLayouts["haribesar"], number> = { sorotan: 5, daftar: 5, linimasa: 5, mihrab: 4 };

/** Pengurus per halaman menurut layout; bagan menampilkan pengurus pertama di tiap halaman ditambah delapan lainnya. */
export const BOARD_PAGE_SIZE: Record<SlideLayouts["pengurus"], number> = { heksagon: 4, kartu: 8, bagan: 8 };

/** Jumlah pengumuman yang tampil menurut layout; papan menampilkan satu pengumuman per halaman. */
export const ANNOUNCEMENT_COUNT: Record<SlideLayouts["pengumuman"], number> = { sorotan: 3, daftar: 5, papan: 5 };

/** Layout dari database atau permintaan: nilai yang tidak dikenal kembali ke bawaan. */
export function normalizeLayouts(raw: unknown): SlideLayouts {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out = { ...DEFAULT_SLIDE_LAYOUTS };
  for (const slot of LAYOUT_SLOTS) {
    const value = src[slot];
    if (typeof value === "string" && (SLIDE_LAYOUTS[slot] as readonly string[]).includes(value)) {
      (out as Record<LayoutSlot, string>)[slot] = value;
    }
  }
  return out;
}

/** Parameter demo `layout=kajian:mihrab,kas:arus`; pasangan yang tidak dikenal diabaikan. */
export function parseLayoutParam(value: string | null): SlideLayouts {
  const raw: Record<string, string> = {};
  for (const pair of (value ?? "").split(",")) {
    const [slot, layout] = pair.split(":").map((part) => part.trim());
    if (slot && layout) raw[slot] = layout;
  }
  return normalizeLayouts(raw);
}

/** Membagi daftar ke halaman berukuran seimbang, mis. 8 item dengan batas 6 menjadi 4 + 4, bukan 6 + 2. */
export function balancedPages<T>(items: T[], max: number): T[][] {
  if (!items.length) return [];
  const pages = Math.ceil(items.length / max);
  const size = Math.ceil(items.length / pages);
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
