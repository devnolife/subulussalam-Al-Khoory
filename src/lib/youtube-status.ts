import type { KabahLink } from "./types";
import { parseYouTube, type YouTubeLink } from "./youtube";

/**
 * Hasil pemeriksaan link YouTube di server:
 * `ok` bisa diputar di layar, `offline` channel sedang tidak siaran langsung, `unavailable` video dihapus,
 * privat, siaran sudah selesai, atau tidak boleh diputar di situs lain, `unknown` YouTube tidak bisa dihubungi.
 */
export type YouTubeStatus = {
  status: "ok" | "offline" | "unavailable" | "unknown";
  /** Video yang diputar; untuk channel = siaran langsung yang sedang berjalan. */
  videoId?: string;
  title?: string;
};

const OK_TTL_MS = 10 * 60_000;
const FAIL_TTL_MS = 2 * 60_000;
const FETCH_TIMEOUT_MS = 6_000;
/** Batas entri cache; kunci baru berasal dari link di Pengaturan dan pemeriksaan di panel. */
const CACHE_MAX = 200;

type Entry = { at: number; result: YouTubeStatus; refreshing?: Promise<YouTubeStatus> };
const cache = new Map<string, Entry>();

function jsonString(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  try {
    return JSON.parse(`"${raw}"`) as string;
  } catch {
    return raw;
  }
}

/** Membaca data pemutar (`ytInitialPlayerResponse`) dari halaman watch atau halaman `/live` channel. */
export function parsePlayerPage(html: string, kind: YouTubeLink["kind"]): YouTubeStatus {
  const at = html.indexOf('"videoDetails":{');
  if (at < 0) return { status: kind === "channel" ? "offline" : "unavailable" };
  const details = html.slice(at, at + 4000);
  const videoId = details.match(/"videoId":"([\w-]{11})"/)?.[1];
  const title = jsonString(details.match(/"title":"((?:[^"\\]|\\.)*)"/)?.[1]);
  const playable = html.match(/"playabilityStatus":\{"status":"(\w+)"/)?.[1] === "OK";
  const embeddable = !/"playableInEmbed":false/.test(html);
  if (kind === "channel") {
    const live = /"isLive":true/.test(details) && !/"isUpcoming":true/.test(details);
    if (!videoId || !live) return { status: "offline", title };
  }
  if (!videoId || !playable || !embeddable) return { status: "unavailable", videoId, title };
  return { status: "ok", videoId, title };
}

async function fetchStatus(link: YouTubeLink): Promise<YouTubeStatus> {
  try {
    const res = await fetch(link.page, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
        "Accept-Language": "id,en;q=0.8",
        // Melewati halaman persetujuan cookie yang tidak berisi data video.
        Cookie: "CONSENT=YES+1; SOCS=CAI",
      },
    });
    if (res.status === 404) return { status: link.kind === "channel" ? "offline" : "unavailable" };
    if (!res.ok) return { status: "unknown" };
    return parsePlayerPage(await res.text(), link.kind);
  } catch {
    return { status: "unknown" };
  }
}

/**
 * Status link dengan cache: hasil baik disimpan 10 menit, hasil gagal 2 menit. Data kedaluwarsa tetap
 * dikembalikan sambil diperbarui di latar agar layar tidak menunggu YouTube.
 */
export async function youtubeStatus(link: YouTubeLink): Promise<YouTubeStatus> {
  if (link.kind === "playlist") return { status: "ok" };
  const key = `${link.kind}:${link.id}`;
  const entry = cache.get(key);
  const ttl = entry?.result.status === "ok" ? OK_TTL_MS : FAIL_TTL_MS;
  if (entry && Date.now() - entry.at < ttl) return entry.result;
  if (entry) {
    entry.refreshing ??= fetchStatus(link).then((result) => {
      // Gangguan sesaat ke YouTube tidak menghentikan siaran yang tadi bisa diputar; dicoba lagi 2 menit kemudian.
      if (result.status === "unknown" && entry.result.status === "ok") {
        cache.set(key, { at: Date.now() - OK_TTL_MS + FAIL_TTL_MS, result: entry.result });
        return entry.result;
      }
      cache.set(key, { at: Date.now(), result });
      return result;
    });
    return entry.result;
  }
  const result = await fetchStatus(link);
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, { at: Date.now(), result });
  return result;
}

/** ID video siaran langsung untuk tiap link channel yang sedang live, dengan kunci `YouTubeLink.id`. */
export async function resolveKabahLive(links: KabahLink[]): Promise<Record<string, string>> {
  const channels = [...new Map(links.map((l) => parseYouTube(l.url)).filter((l) => l?.kind === "channel").map((l) => [l!.id, l!])).values()];
  const results = await Promise.all(channels.map(async (c) => [c.id, await youtubeStatus(c)] as const));
  return Object.fromEntries(results.flatMap(([id, r]) => (r.status === "ok" && r.videoId ? [[id, r.videoId]] : [])));
}
