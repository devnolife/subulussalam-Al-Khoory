import type { KabahLink, Settings } from "./types";
import { parseYouTube, videoEmbedUrl } from "./youtube";

/** Batas jumlah link di Pengaturan › Live Ka'bah. */
export const KABAH_LINK_MAX = 10;
/** Batas panjang judul tampilan per link. */
export const KABAH_TITLE_MAX = 80;

/** Channel resmi KSA Qur'an TV: link channel selalu mengikuti siaran langsung Masjidil Haram yang sedang berjalan. */
export const DEFAULT_KABAH_LINKS: KabahLink[] = [{ url: "https://www.youtube.com/channel/UCos52azQNBgW63_9uDJoPDA/live", title: "" }];

/** Link bawaan versi lama; videonya sudah berhenti, jadi diganti link bawaan baru saat data lama dibaca. */
const LEGACY_DEFAULT_URLS = new Set(["https://www.youtube.com/watch?v=l43w1oD0B8g", "https://www.youtube.com/watch?v=NGJ2z3cIKHI"]);

function cleanLinks(list: unknown[]): KabahLink[] {
  return list.flatMap((item) => {
    const raw = typeof item === "string" ? { url: item } : item && typeof item === "object" ? (item as Record<string, unknown>) : {};
    const url = typeof raw.url === "string" ? raw.url.trim() : "";
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    return url ? [{ url, title }] : [];
  });
}

/**
 * Pengaturan Live Ka'bah dalam bentuk terbaru (`links`). Data lama berisi `youtubeUrl` + `backupUrl`
 * diubah menjadi daftar dengan urutan yang sama; link bawaan lama yang sudah mati diganti link bawaan baru.
 */
export function normalizeKabah(raw: unknown): Settings["kabah"] {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const sound = typeof r.sound === "boolean" ? r.sound : true;
  if (Array.isArray(r.links)) return { links: cleanLinks(r.links).slice(0, KABAH_LINK_MAX), sound };
  if (!("youtubeUrl" in r) && !("backupUrl" in r)) return { links: DEFAULT_KABAH_LINKS, sound };
  const links: KabahLink[] = [];
  for (const link of cleanLinks([r.youtubeUrl, r.backupUrl])) {
    const next = LEGACY_DEFAULT_URLS.has(link.url) ? DEFAULT_KABAH_LINKS : [link];
    for (const l of next) if (!links.some((x) => x.url === l.url)) links.push(l);
  }
  return { links, sound };
}

/** Sumber yang diputar layar sesuai urutan: tanpa link yang tidak dikenali dan tanpa duplikat. */
export type KabahSource = { src: string; title: string; kind: "video" | "channel" | "playlist"; videoId?: string };

/**
 * `live` berisi ID video siaran untuk link channel (lihat `resolveKabahLive`); channel yang sedang tidak
 * siaran langsung dilewati.
 */
export function kabahSources(kabah: unknown, live: Record<string, string> = {}): KabahSource[] {
  const seen = new Set<string>();
  const out: KabahSource[] = [];
  for (const link of normalizeKabah(kabah).links) {
    const parsed = parseYouTube(link.url);
    if (!parsed) continue;
    const videoId = parsed.kind === "channel" ? live[parsed.id] : parsed.kind === "video" ? parsed.id : undefined;
    const src = parsed.kind === "channel" ? (videoId ? videoEmbedUrl(videoId) : null) : parsed.embed;
    if (!src || seen.has(src)) continue;
    seen.add(src);
    out.push({ src, title: link.title, kind: parsed.kind, videoId });
  }
  return out;
}

/**
 * Pengaturan Live Ka'bah untuk layar TV. `youtubeUrl` dan `backupUrl` (format lama) tetap dikirim agar layar
 * yang masih memakai versi aplikasi sebelumnya tidak error sebelum dimuat ulang; isinya dua video pertama
 * yang bisa diputar.
 */
export function kabahForDisplay(kabah: Settings["kabah"], live: Record<string, string>): Settings["kabah"] {
  const [youtubeUrl = "", backupUrl = ""] = kabahSources(kabah, live).flatMap((s) =>
    s.videoId ? [`https://www.youtube.com/watch?v=${s.videoId}`] : [],
  );
  return { ...kabah, youtubeUrl, backupUrl };
}
