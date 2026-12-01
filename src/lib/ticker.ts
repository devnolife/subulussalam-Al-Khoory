import type { Announcement } from "./types";

export type TickerItem = { text: string; highlight?: boolean };

/** Pengumuman yang sedang berlaku: aktif dan belum melewati tanggal "tampil sampai". Sama dengan yang dikirim ke layar. */
export function isAnnouncementLive(a: Pick<Announcement, "active" | "endsAt">, today: string): boolean {
  return a.active && (!a.endsAt || a.endsAt >= today);
}

/** "Hari ini", "Besok", atau "N hari lagi". */
export function countdownLabel(days: number): string {
  return days <= 0 ? "Hari ini" : days === 1 ? "Besok" : `${days} hari lagi`;
}

/**
 * Isi teks berjalan di bawah layar TV: pengumuman bertanda running text (atau tiga kalimat bawaan
 * bila belum ada), lalu hari besar Islam terdekat sebagai sorotan.
 */
export function tickerItems(
  announcements: Pick<Announcement, "title" | "body" | "showTicker">[],
  mosqueName: string,
  nearest?: { name: string; daysLeft: number } | null,
): TickerItem[] {
  const items: TickerItem[] = announcements
    .filter((a) => a.showTicker)
    .map((a) => ({ text: a.title ? `${a.title}: ${a.body}` : a.body }));
  if (!items.length) {
    items.push(
      { text: `Selamat datang di ${mosqueName}` },
      { text: "Luruskan dan rapatkan shaf, karena lurusnya shaf termasuk kesempurnaan shalat" },
      { text: "Mohon nonaktifkan atau senyapkan telepon genggam selama berada di dalam masjid" },
    );
  }
  if (nearest) {
    items.push({
      text: nearest.daysLeft <= 0 ? `Hari ini: ${nearest.name}` : `${nearest.name} ${countdownLabel(nearest.daysLeft).toLowerCase()}`,
      highlight: true,
    });
  }
  return items;
}
