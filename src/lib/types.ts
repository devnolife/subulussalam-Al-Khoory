import type { ClockSetting } from "./clock";
import type { SlideLayouts } from "./layouts";
import type { PanelTheme } from "./panel-theme";

export const PRAYER_KEYS = ["imsak", "subuh", "terbit", "dzuhur", "ashar", "maghrib", "isya"] as const;
export type PrayerKey = (typeof PRAYER_KEYS)[number];
export const FARDH_KEYS = ["subuh", "dzuhur", "ashar", "maghrib", "isya"] as const;
export type FardhKey = (typeof FARDH_KEYS)[number];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  imsak: "Imsak",
  subuh: "Subuh",
  terbit: "Terbit",
  dzuhur: "Dzuhur",
  ashar: "Ashar",
  maghrib: "Maghrib",
  isya: "Isya",
};

/** "HH:MM" per waktu, dalam zona WITA. */
export type PrayerTimes = Record<PrayerKey, string>;
/** `manual`: semua waktu hari itu diisi pengurus lewat Jam manual. */
export type DayTimes = { date: string; times: PrayerTimes; source: "kemenag" | "muhammadiyah" | "offline" | "manual" };

/** Sumber jadwal otomatis: Muhammadiyah (API KHGT, Majelis Tarjih) atau Kemenag RI (myQuran). */
export const PRAYER_SOURCES = ["muhammadiyah", "kemenag"] as const;
export type PrayerSource = (typeof PRAYER_SOURCES)[number];

/** Kalender Hijriah: KHGT Muhammadiyah (awal bulan dari situs KHGT) atau Umm al-Qura. */
export const HIJRI_SOURCES = ["khgt", "ummalqura"] as const;
export type HijriSource = (typeof HIJRI_SOURCES)[number];

export const MODULE_TYPES = [
  "beranda",
  "kabah",
  "slides",
  "kajian",
  "jumat",
  "kas",
  "ayat",
  "qris",
  "pengumuman",
  "haribesar",
  "donatur",
  "pengurus",
  "ramadhan",
] as const;
export type ModuleType = (typeof MODULE_TYPES)[number];
export const MODULE_LABELS: Record<ModuleType, string> = {
  beranda: "Beranda (foto & jadwal)",
  kabah: "Live TV",
  slides: "Slide Poster",
  kajian: "Jadwal Kajian",
  jumat: "Imam & Khatib Jumat",
  kas: "Laporan Kas",
  ayat: "Ayat / Hadits",
  qris: "QRIS Donasi",
  pengumuman: "Pengumuman",
  haribesar: "Hari Besar Islam",
  donatur: "Donatur & ZISWAF",
  pengurus: "Pengurus Masjid",
  ramadhan: "Ramadhan & Hari Raya",
};

/**
 * Tampilan TV selama khutbah Jum'at:
 * - `khutbah`: layar gelap "Khutbah Jum'at Sedang Berlangsung" (bawaan);
 * - `teks`: layar gelap dengan judul dan pesan sendiri;
 * - `slide`: satu slide pilihan (`module`) terus tampil;
 * - `biasa`: tanpa layar khutbah, urutan slide berjalan seperti biasa.
 */
export const KHUTBAH_MODES = ["khutbah", "teks", "slide", "biasa"] as const;
export type KhutbahMode = (typeof KHUTBAH_MODES)[number];
export type KhutbahScreen = {
  mode: KhutbahMode;
  title: string;
  text: string;
  module: ModuleType;
  /** Lama tampilan khutbah (menit) sejak adzan Jum'at selesai. */
  minutes: number;
  /** Lama layar "Sholat Jum'at Sedang Berlangsung" (menit) setelah tampilan khutbah. */
  shalatMin: number;
};

export type PlaylistItem = {
  id: number;
  /** Layar TV pemilik urutan ini (1–4). */
  displayId?: number;
  type: ModuleType;
  durationSec: number;
  sort: number;
  enabled: boolean;
  pinned: boolean;
};

/** Layar TV yang bisa diatur terpisah: /display/1 sampai /display/4. */
export const DISPLAY_IDS = [1, 2, 3, 4] as const;
export type DisplayId = (typeof DISPLAY_IDS)[number];

export function parseDisplayId(value: unknown): DisplayId | null {
  const n = typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  return (DISPLAY_IDS as readonly number[]).includes(n) ? (n as DisplayId) : null;
}

export const DISPLAY_THEMES = ["bawaan", "klasik", "zamrud", "malam", "marun"] as const;
export type DisplayTheme = (typeof DISPLAY_THEMES)[number];
export const DEFAULT_DISPLAY_THEME = "bawaan" satisfies DisplayTheme;
export const DISPLAY_THEME_LABELS: Record<DisplayTheme, string> = {
  bawaan: "Bawaan (Klasik)",
  klasik: "Klasik",
  zamrud: "Zamrud",
  malam: "Malam",
  marun: "Marun",
};

/** Sikap layar terhadap siaran kamera masjid. */
export const CAMERA_MODES = ["replace", "focus", "off"] as const;
export type CameraMode = (typeof CAMERA_MODES)[number];
export const CAMERA_MODE_LABELS: Record<CameraMode, string> = {
  replace: "Gantikan Live TV",
  focus: "Tampilkan terus selama siaran",
  off: "Jangan tampilkan kamera",
};

/** "Tampilkan sekarang" dari remote; `until` null = sampai dilepas. */
export type DisplayOverride = { type: ModuleType | null; until: number | null };

export type DisplayConfig = {
  id: DisplayId;
  name: string;
  theme: DisplayTheme;
  cameraMode: CameraMode;
  /** false = layar ini selalu senyap, mis. bila beberapa TV berada di ruangan yang sama. */
  sound: boolean;
  /** Tata letak tiap jenis slide di layar ini; lihat src/lib/layouts.ts. */
  layouts: SlideLayouts;
  override: DisplayOverride;
};

/** "TV 2", atau "TV 2 · Serambi" bila layar diberi nama. */
export function displayLabel(d: { id: number; name: string }): string {
  const base = `TV ${d.id}`;
  const name = d.name.trim();
  return name && name !== base ? `${base} · ${name}` : base;
}

/** Status satu layar untuk panel Remote. */
export type ScreenStatus = DisplayConfig & {
  /** Jumlah perangkat yang sedang membuka halaman layar ini. */
  connected: number;
  /** Dari perangkat tersebut, yang memakai kunci benar sehingga bisa menerima siaran kamera. */
  keyed: number;
  lastSeen: number | null;
};

export type IceServer = { urls: string | string[]; username?: string; credential?: string };

/** Siaran kamera yang sedang berjalan; hanya dikirim ke layar yang memakai kunci yang benar. */
export type CameraInfo = { session: string; audio: boolean; iceServers: IceServer[] };

export type Announcement = {
  id: number;
  title: string;
  body: string;
  showTicker: boolean;
  showPanel: boolean;
  active: boolean;
  endsAt: string | null;
  sort: number;
};

export type Speaker = {
  id: number;
  name: string;
  /** Profil singkat, mis. "Dosen Fakultas Agama Islam". */
  profile: string;
  photo: string;
  active: boolean;
  sort: number;
};

/** Pemateri siap tampil: dari daftar pembicara bila terhubung, atau nama yang diketik manual. */
export type SpeakerCard = { name: string; profile: string; photo: string | null };

/** weekly = rutin tiap pekan, once = sekali pada tanggal tertentu, text = jadwal teks bebas (data lama). */
export const KAJIAN_RECURRENCES = ["weekly", "once", "text"] as const;
export type KajianRecurrence = (typeof KAJIAN_RECURRENCES)[number];

export type Kajian = {
  id: number;
  title: string;
  /** Nama pemateri; bila `speakerId` terisi, berisi salinan nama dari daftar pembicara. */
  speaker: string;
  speakerId: number | null;
  recurrence: KajianRecurrence;
  /** 0 = Ahad … 6 = Sabtu (untuk kajian rutin). */
  dayOfWeek: number | null;
  /** Tanggal kajian sekali ("YYYY-MM-DD"). */
  date: string | null;
  /** "HH:MM" WITA, boleh kosong. */
  startTime: string;
  endTime: string;
  /** Jadwal teks bebas (kajian lama). */
  schedule: string;
  /** Keterangan waktu, mis. "Ba'da Maghrib". */
  time: string;
  location: string;
  banner: string;
  active: boolean;
  sort: number;
};

export type Jumat = {
  id: number;
  date: string;
  khatib: string;
  khatibSpeakerId: number | null;
  imam: string;
  muadzin: string;
  theme: string;
};

export type BoardMember = {
  id: number;
  name: string;
  position: string;
  photo: string;
  active: boolean;
  sort: number;
};

/** Petugas tarawih pada malam tanggal `date` (malam sebelum hari puasa berikutnya). */
export type Tarawih = {
  id: number;
  date: string;
  imam: string;
  speaker: string;
  speakerId: number | null;
  theme: string;
};

export const IED_KINDS = ["fitri", "adha"] as const;
export type IedKind = (typeof IED_KINDS)[number];
export const IED_LABELS: Record<IedKind, string> = { fitri: "Idul Fitri", adha: "Idul Adha" };

export type Ied = {
  id: number;
  kind: IedKind;
  date: string;
  /** "HH:MM" WITA. */
  time: string;
  location: string;
  khatib: string;
  imam: string;
  note: string;
};

export const ZISWAF_KINDS = ["zakat", "infaq", "sedekah", "wakaf"] as const;
export type ZiswafKind = (typeof ZISWAF_KINDS)[number];
export const ZISWAF_LABELS: Record<ZiswafKind, string> = {
  zakat: "Zakat",
  infaq: "Infaq",
  sedekah: "Sedekah",
  wakaf: "Wakaf",
};

export type FinanceCategory = {
  id: number;
  name: string;
  kind: "in" | "out";
  ziswaf: ZiswafKind | null;
  active: boolean;
  sort: number;
  /** Kode akun dan kelompok ("Master Kategori") dari master data keuangan, mis. "4901012" dan "Iuran". */
  code?: string;
  groupName?: string;
  /** Pemasukan saldo awal: menambah saldo, tetapi tidak dihitung sebagai pemasukan periode (lib/finance-categories.ts). */
  opening?: boolean;
  /** Nama dalam bahasa Inggris (kolom "Name" di master data). */
  nameEn?: string;
  /** Pembuat dan pengubah terakhir beserta waktunya (ISO); kosong/null untuk kategori bawaan. */
  createdBy?: string;
  createdAt?: string | null;
  updatedBy?: string;
  updatedAt?: string | null;
};

export type FinanceEntry = {
  id: number;
  date: string;
  kind: "in" | "out";
  amount: number;
  description: string;
  categoryId: number | null;
  /** Nama donatur (opsional, hanya pemasukan). */
  donor: string;
  /** false = tampil sebagai "Hamba Allah" di layar. */
  showDonor: boolean;
  /** Kunci baris hasil impor CSV/Excel; null untuk transaksi yang dicatat manual. */
  externalRef?: string | null;
  /** Nama pengguna yang mencatat dan waktunya (ISO); kosong/null untuk data lama tanpa riwayat. */
  createdBy?: string;
  createdAt?: string | null;
  /** Pengubah terakhir dan waktunya; kosong/null bila belum pernah diubah. */
  updatedBy?: string;
  updatedAt?: string | null;
};

export type Verse = {
  id: number;
  arabic: string;
  translation: string;
  source: string;
  active: boolean;
};

export type Slide = {
  id: number;
  image: string;
  caption: string;
  active: boolean;
  sort: number;
};

export type PrayerConfig = {
  /** Sumber jadwal otomatis sebelum koreksi dan jam manual. */
  source: PrayerSource;
  corrections: Record<PrayerKey, number>;
  iqamahMin: Record<FardhKey, number>;
  /** Detik tambahan (0–59) di atas `iqamahMin`; jeda iqamah = menit + detik ini. */
  iqamahSec: Record<FardhKey, number>;
  shalatMin: Record<FardhKey, number>;
  adzanSec: number;
  /** Lama layar doa setelah adzan; 0 = tanpa layar doa. Tidak dipakai saat Jum'at. */
  doaSec: number;
  /** Urutan layar Jum'at setelah adzan: khutbah, lalu "Sholat Jum'at Sedang Berlangsung". */
  khutbah: KhutbahScreen;
  /**
   * Jam manual menggantikan jadwal otomatis untuk waktu yang diisi ("HH:MM"); "" = tetap otomatis.
   * Koreksi menit tidak berlaku untuk waktu yang diisi manual.
   */
  manual: { active: boolean; times: PrayerTimes };
};

export type HijriMonthStart = { year: number; month: number; start: string };

/** Awal bulan Hijriah dari KHGT Muhammadiyah yang tersimpan di server; `updatedAt` null = belum pernah tersambung. */
export type KhgtCalendar = { months: HijriMonthStart[]; updatedAt: number | null };

/** Satu link YouTube di giliran Live TV; `title` kosong = siaran Ka'bah dengan judul dan lencana LIVE bawaan. */
export type KabahLink = { url: string; title: string };

export type Settings = {
  mosque: { name: string; subtitle: string; address: string; logo: string | null };
  location: { lat: number; lng: number; kemenagCityId: string; cityName: string };
  prayer: PrayerConfig;
  /** Sumber kalender Hijriah; awal bulan yang diisi pengurus (`hijriMonths`) selalu didahulukan. */
  hijriSource: HijriSource;
  hijriOffset: number;
  /** Tanggal Masehi awal bulan Hijriah sesuai penetapan pengurus; menimpa KHGT dan Umm al-Qura untuk bulan itu. */
  hijriMonths: HijriMonthStart[];
  /** Data KHGT dari server (hanya dibaca, tidak disimpan lewat Pengaturan). */
  khgt?: KhgtCalendar;
  /** Diputar berurutan; link yang gagal, tidak mulai, atau selesai diganti link berikutnya. */
  kabah: {
    links: KabahLink[];
    sound: boolean;
    /** Format lama, hanya dikirim ke layar TV untuk versi aplikasi sebelumnya (lihat `kabahForDisplay`). */
    youtubeUrl?: string;
    backupUrl?: string;
  };
  qris: { image: string | null; bankName: string; accountNo: string; accountName: string; note: string };
  /**
   * Hari besar Islam yang disembunyikan dari layar (kunci di `ISLAMIC_DAYS`). Disimpan sebagai daftar yang disembunyikan
   * agar hari besar yang ditambahkan kelak langsung tampil.
   */
  islamicDays: { hidden: string[] };
  emergency: { active: boolean; text: string };
  manualPrayer: { prayer: FardhKey | null; startedAt: number | null };
  /**
   * Koreksi jam masjid dalam detik (Pengaturan › Jam layar TV), untuk server yang jamnya terlambat atau terlalu cepat.
   * Layar TV, jadwal adzan/iqamah, dan beranda panel memakai jam server + koreksi ini (`lib/clock.ts`).
   */
  clock: ClockSetting;
  /** Tampilan panel pengurus, login, portal, dan simulasi (bukan layar TV). */
  panel: { theme: PanelTheme };
};

/** Transaksi untuk layar publik: tanpa nama donatur. */
export type FinanceRecent = {
  id: number;
  date: string;
  kind: "in" | "out";
  amount: number;
  description: string;
  category: string | null;
};

export type FinanceSummary = {
  balance: number;
  monthIn: number;
  monthOut: number;
  /** Bulan laporan "YYYY-MM" (WITA): monthIn, monthOut, categories, dan rincian slide kas memakai bulan ini. */
  month: string;
  monthLabel: string;
  year: number;
  /** Enam transaksi terbaru dari semua bulan (bukan hanya bulan laporan), terbaru dulu. */
  recent: FinanceRecent[];
  /** Total per kategori bulan ini, terbesar dulu. */
  categories: { name: string; kind: "in" | "out"; amount: number }[];
  /** Donatur terbaru (60 hari terakhir); nama yang tidak boleh tampil sudah diganti "Hamba Allah". */
  donors: { id: number; date: string; name: string; amount: number; category: string | null }[];
  /** Jumlah donatur berbeda (menurut nama yang dicatat) pada pemasukan bulan ini. */
  monthDonors: number;
  /** Penerimaan (pemasukan) dan penyaluran (pengeluaran) per jenis ZISWAF. */
  ziswaf: { kind: ZiswafKind; monthIn: number; monthOut: number; yearIn: number; yearOut: number }[];
};

export type Weather = { temperature: number; code: number; label: string; updatedAt: number } | null;

export type DisplayKajian = Kajian & { presenter: SpeakerCard | null };
export type DisplayJumat = Jumat & { khatibCard: SpeakerCard | null };
export type DisplayTarawih = Tarawih & { presenter: SpeakerCard | null };

export type DisplayState = {
  demo?: {
    phase: "normal" | "adzan" | "doa" | "iqamah" | "shalat" | "emergency";
    /** Waktu simulasi untuk modul musiman (Ramadhan) agar contoh tetap bisa dilihat di luar musimnya. */
    seasonNow?: number;
  };
  settings: Omit<Settings, never>;
  /** Pengaturan layar TV yang meminta data ini. */
  display: DisplayConfig;
  camera: CameraInfo | null;
  playlist: PlaylistItem[];
  announcements: Announcement[];
  /** Kajian aktif; kajian sekali yang tanggalnya sudah lewat tidak dikirim. */
  kajian: DisplayKajian[];
  jumat: DisplayJumat[];
  board: BoardMember[];
  /** Petugas tarawih mulai malam ini. */
  tarawih: DisplayTarawih[];
  /** Sholat Ied mulai hari ini. */
  ied: Ied[];
  finance: FinanceSummary;
  verse: Verse | null;
  slides: Slide[];
  prayer: { today: DayTimes; tomorrow: DayTimes };
  weather: Weather;
  serverTime: number;
  /** ID video siaran langsung untuk link channel di Live TV yang sedang live, dengan kunci ID/nama channel. */
  kabahLive?: Record<string, string>;
  version: number;
};
