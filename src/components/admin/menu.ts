import {
  BookOpen,
  CalendarDays,
  CalendarHeart,
  Clock3,
  FileUp,
  History,
  Images,
  Landmark,
  LayoutDashboard,
  LayoutTemplate,
  ListOrdered,
  Megaphone,
  Mic2,
  MoonStar,
  ScrollText,
  Settings,
  Sparkles,
  Tags,
  Tv,
  UsersRound,
  UserCog,
  Video,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { can, routePermission, type Role } from "../../lib/permissions";

export type MenuItem = { href: string; label: string; desc: string; icon: LucideIcon };
export type MenuGroup = { label: string | null; items: MenuItem[] };

export const HOME_HREF = "/admin";

/** id elemen panel yang dibuat inert selama sheet "Lainnya" di HP terbuka. */
export const PANEL_APP_ID = "panel-app";

// Warna ikon mengikuti peran modul di layar TV (DESIGN.md).
export const CONTENT_MENU: MenuItem[] = [
  { href: "/admin/pengumuman", label: "Pengumuman", desc: "Teks berjalan dan informasi", icon: Megaphone },
  { href: "/admin/kajian", label: "Jadwal kajian", desc: "Kegiatan dan pemateri", icon: BookOpen },
  { href: "/admin/pembicara", label: "Pembicara", desc: "Ustadz, khatib, dan fotonya", icon: Mic2 },
  { href: "/admin/jumat", label: "Petugas Jumat", desc: "Khatib, imam, dan muazin", icon: CalendarDays },
  { href: "/admin/tarawih", label: "Petugas tarawih", desc: "Imam dan penceramah Ramadhan", icon: MoonStar },
  { href: "/admin/ied", label: "Sholat Ied", desc: "Idul Fitri dan Idul Adha", icon: Sparkles },
  { href: "/admin/hari-besar", label: "Hari besar Islam", desc: "Pilih yang tampil di layar", icon: CalendarHeart },
  { href: "/admin/pengurus", label: "Pengurus", desc: "Susunan pengurus masjid", icon: UsersRound },
  { href: "/admin/ayat", label: "Ayat dan hadis", desc: "Renungan harian", icon: ScrollText },
  { href: "/admin/slide", label: "Poster", desc: "Gambar kegiatan", icon: Images },
];

export const FINANCE_MENU: MenuItem[] = [
  { href: "/admin/kas", label: "Kas dan infak", desc: "Pemasukan dan pengeluaran", icon: Wallet },
  { href: "/admin/kas/kategori", label: "Kategori kas", desc: "Jenis transaksi dan ZISWAF", icon: Tags },
  { href: "/admin/kas/impor", label: "Impor transaksi", desc: "Dari file CSV atau Excel", icon: FileUp },
];

export const MENU_GROUPS: MenuGroup[] = [
  { label: "Umum", items: [{ href: HOME_HREF, label: "Beranda", desc: "Ringkasan masjid hari ini", icon: LayoutDashboard }] },
  {
    label: "Layar TV",
    items: [
      { href: "/admin/remote", label: "Remote layar", desc: "Kendali langsung TV 1–4", icon: Tv },
      { href: "/admin/playlist", label: "Urutan tampilan", desc: "Modul di tiap layar", icon: ListOrdered },
      { href: "/admin/layout-slide", label: "Layout slide", desc: "Tata letak tiap jenis slide", icon: LayoutTemplate },
      { href: "/admin/jadwal-sholat", label: "Jadwal sholat", desc: "Iqamah, jam manual, koreksi", icon: Clock3 },
      { href: "/admin/khutbah-jumat", label: "Khutbah Jum'at", desc: "Tampilan dan lama layar Jum'at", icon: Landmark },
      { href: "/admin/kamera", label: "Siaran kamera", desc: "Video langsung ke TV", icon: Video },
    ],
  },
  { label: "Konten layar", items: CONTENT_MENU },
  { label: "Keuangan", items: FINANCE_MENU },
  {
    label: "Sistem",
    items: [
      { href: "/admin/pengguna", label: "Pengguna", desc: "Akun pengurus dan peran", icon: UserCog },
      { href: "/admin/riwayat", label: "Riwayat aktivitas", desc: "Siapa mengubah apa dan kapan", icon: History },
      { href: "/admin/pengaturan", label: "Pengaturan", desc: "Akun dan identitas masjid", icon: Settings },
    ],
  },
];

/** Halaman panel yang boleh dibuka peran ini (batas sebenarnya tetap dijaga API). */
export function canOpen(role: Role, href: string): boolean {
  const permission = routePermission(href);
  return !permission || can(role, permission);
}

export function menuFor(role: Role): MenuGroup[] {
  return MENU_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => canOpen(role, i.href)) })).filter((g) => g.items.length > 0);
}

/** Calon tab navigasi bawah (HP/tablet) dengan label pendek; diambil 4 pertama yang boleh dibuka peran ini. */
const BOTTOM_TABS = [
  { href: HOME_HREF, label: "Beranda" },
  { href: "/admin/remote", label: "Remote" },
  { href: "/admin/playlist", label: "Tampilan" },
  { href: "/admin/kas", label: "Kas" },
  { href: "/admin/pengumuman", label: "Pengumuman" },
  { href: "/admin/kajian", label: "Kajian" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
];

export function bottomTabsFor(role: Role): (MenuItem & { short: string })[] {
  const items = new Map(menuFor(role).flatMap((g) => g.items.map((i) => [i.href, i] as const)));
  return BOTTOM_TABS.flatMap((t) => {
    const item = items.get(t.href);
    return item ? [{ ...item, short: t.label }] : [];
  }).slice(0, 4);
}
