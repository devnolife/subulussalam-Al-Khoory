export type YouTubePlayer = {
  destroy(): void;
  mute(): void;
  unMute(): void;
  playVideo(): void;
  isMuted?: () => boolean;
  getPlayerState?: () => number;
  getPlaylist?: () => string[] | null;
  getPlaylistIndex?: () => number;
};

type PlayerEvent = { data: number };

export type YouTubeApi = {
  Player: new (
    iframe: HTMLIFrameElement,
    options: {
      events: {
        onStateChange?: (event: PlayerEvent) => void;
        onError?: (event: PlayerEvent) => void;
        onAutoplayBlocked?: () => void;
      };
    },
  ) => YouTubePlayer;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let loading: Promise<YouTubeApi> | null = null;
let failedAt = 0;
/** Setelah YouTube gagal dimuat, slot Live Ka'bah dilewati selama ini sebelum dicoba lagi. */
const YOUTUBE_RETRY_MS = 5 * 60_000;

/** False bila YouTube baru saja tidak terjangkau (mis. internet masjid putus). */
export function youtubeReachable(now: number = Date.now()): boolean {
  return now - failedAt >= YOUTUBE_RETRY_MS;
}

/** Memuat YouTube IFrame API satu kali per halaman; gagal muat boleh dicoba lagi. */
export function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  loading ??= new Promise<YouTubeApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      failedAt = 0;
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      loading = null;
      failedAt = Date.now();
      script.remove();
      reject(new Error("YouTube IFrame API gagal dimuat"));
    };
    document.head.appendChild(script);
  });
  return loading;
}
