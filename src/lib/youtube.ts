/** Parameter embed: mulai senyap agar autoplay diizinkan browser, tanpa kontrol dan video terkait. */
const PARAMS = "autoplay=1&mute=1&controls=0&modestbranding=1&rel=0&playsinline=1";

/**
 * Link YouTube yang dikenali. `page` adalah halaman YouTube biasa untuk dibuka atau diperiksa server.
 * `embed` kosong untuk channel: YouTube tidak lagi mendukung embed `live_stream?channel=`, jadi server
 * mencari ID video siaran langsung yang sedang berjalan dari halaman `/live` channel itu.
 */
export type YouTubeLink = { kind: "video" | "channel" | "playlist"; id: string; page: string; embed: string | null };

export const videoEmbedUrl = (id: string) => `https://www.youtube.com/embed/${id}?${PARAMS}`;

/**
 * Mengenali link video (watch?v=, youtu.be, /live/, /shorts/, /embed/, ID polos), playlist (playlist?list=),
 * dan channel (/channel/UC…, /@nama, /c/nama, /user/nama).
 */
export function parseYouTube(input: string): YouTubeLink | null {
  const s = input.trim();
  if (!s) return null;
  // "videoseries" dan "live_stream" juga 11 huruf, jadi dikecualikan dari pola ID video.
  const id =
    s.match(/[?&]v=([\w-]{11})(?![\w-])/)?.[1] ??
    s.match(/youtu\.be\/([\w-]{11})(?![\w-])/)?.[1] ??
    s.match(/youtube(?:-nocookie)?\.com\/(?:live|embed|shorts)\/(?!videoseries|live_stream)([\w-]{11})(?![\w-])/)?.[1] ??
    (/^[\w-]{11}$/.test(s) ? s : null);
  if (id) return { kind: "video", id, page: `https://www.youtube.com/watch?v=${id}`, embed: videoEmbedUrl(id) };
  const list = s.match(/youtube(?:-nocookie)?\.com\/.*[?&]list=([\w-]{12,64})/)?.[1];
  if (list) {
    return {
      kind: "playlist",
      id: list,
      page: `https://www.youtube.com/playlist?list=${list}`,
      embed: `https://www.youtube.com/embed/videoseries?list=${list}&${PARAMS}`,
    };
  }
  const channel =
    s.match(/youtube\.com\/channel\/(UC[\w-]{22})(?![\w-])/)?.[1] ??
    s.match(/youtube(?:-nocookie)?\.com\/embed\/live_stream\?(?:.*&)?channel=(UC[\w-]{22})(?![\w-])/)?.[1] ??
    s.match(/youtube\.com\/(@[\w.-]{3,30})/)?.[1] ??
    s.match(/youtube\.com\/((?:c|user)\/[\w.-]{1,100})/)?.[1] ??
    (/^UC[\w-]{22}$/.test(s) ? s : null);
  if (channel) return { kind: "channel", id: channel, page: `https://www.youtube.com/${channel.startsWith("UC") ? `channel/${channel}` : channel}/live`, embed: null };
  return null;
}

/** URL embed untuk link video atau playlist; null untuk channel (perlu ID siaran dari server) dan link tak dikenal. */
export function youtubeEmbedUrl(input: string): string | null {
  return parseYouTube(input)?.embed ?? null;
}
