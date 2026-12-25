"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DisplayId, DisplayState } from "@/lib/types";
import { addDays, witaDateStr, witaParts } from "@/lib/time";
import { computeOfflineTimes } from "@/lib/prayer/offline";
import { applyPrayerConfig } from "@/lib/prayer/schedule";
import { normalizeLayouts } from "@/lib/layouts";
import { isPreview, screenClientId, screenKey, withPreviewModule } from "./screen";
import { registerScreenWorker, warmScreenCache } from "./offline";

/** Server yang tidak menjawab dianggap putus, agar layar segera memakai salinan data. */
const FETCH_TIMEOUT_MS = 10_000;
/** Jeda sebelum menyambung ulang realtime yang ditutup karena respons error (mis. 502 dari proxy). */
const STREAM_RETRY_MS = 10_000;

/** Salinan data terakhir per layar, dipakai bila server tidak terjangkau. */
const snapshotKey = (tv: DisplayId) => `masjid-display-snapshot:${tv}`;
const LEGACY_SNAPSHOT_KEY = "masjid-display-snapshot";

function readSnapshot(tv: DisplayId): DisplayState | null {
  try {
    const data = JSON.parse(localStorage.getItem(snapshotKey(tv)) ?? "null") as DisplayState | null;
    // Salinan dari versi sebelum ada TV 1–3 tidak punya `display`; salinan sebelum ada layout slide tidak punya `layouts`.
    if (!data?.display) return null;
    return { ...data, display: { ...data.display, layouts: normalizeLayouts(data.display.layouts) } };
  } catch {
    return null;
  }
}

/** Jika data tersimpan sudah basi (TV offline lewat tengah malam), hitung jadwal secara lokal. */
function freshenPrayer(state: DisplayState, now: number): DisplayState {
  const today = witaDateStr(now);
  if (state.prayer.today.date === today) return state;
  const { lat, lng } = state.settings.location;
  const tomorrowDate = addDays(today, 1);
  const pick = (date: string) =>
    state.prayer.tomorrow.date === date ? state.prayer.tomorrow : applyPrayerConfig(computeOfflineTimes(date, lat, lng), state.settings.prayer);
  return { ...state, prayer: { today: pick(today), tomorrow: pick(tomorrowDate) } };
}

export type ConnectionStatus = "connecting" | "online" | "offline";

async function fetchScreen(tv: DisplayId): Promise<DisplayState | { demoError: string }> {
  const search = new URLSearchParams(location.search);
  const demo = search.get("demo") === "1";
  const params = new URLSearchParams();
  if (demo) {
    params.set("demo", "1");
    for (const key of ["module", "phase", "tema", "layout"]) {
      const value = search.get(key);
      if (value !== null) params.set(key, value);
    }
  } else {
    params.set("tv", String(tv));
    if (isPreview()) params.set("preview", "1");
    else {
      const key = screenKey(tv);
      if (key) params.set("key", key);
    }
  }
  const signal = typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(FETCH_TIMEOUT_MS) : undefined;
  const res = await fetch(`/api/display/state?${params}`, { cache: "no-store", signal });
  if (demo && (res.status === 400 || res.status === 404)) {
    const body: { error?: string } = await res.json();
    return { demoError: body.error || `Simulasi tidak dapat dibuka (HTTP ${res.status})` };
  }
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export function useDisplayData(tv: DisplayId) {
  const [state, setState] = useState<DisplayState | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [demoError, setDemoError] = useState("");
  const offsetRef = useRef(0);
  const [offset, setOffset] = useState(0);

  const load = useCallback(() => {
    const t0 = Date.now();
    return fetchScreen(tv).then((data) => {
      if ("demoError" in data) {
        setDemoError(data.demoError);
        return;
      }
      const t1 = Date.now();
      offsetRef.current = data.serverTime - (t0 + t1) / 2;
      setOffset(offsetRef.current);
      setState(withPreviewModule(data));
      if (data.demo) {
        setDemoError("");
        setStatus("online");
      } else if (!isPreview()) {
        setStatus("online");
        // Siaran kamera tidak ikut disimpan: sesi lama tidak berguna saat server tidak terjangkau.
        localStorage.setItem(snapshotKey(tv), JSON.stringify({ ...data, camera: null }));
        localStorage.removeItem(LEGACY_SNAPSHOT_KEY);
        warmScreenCache(data);
      }
    }).catch(() => {
      setStatus("offline");
      if (new URLSearchParams(location.search).get("demo") === "1") return;
      setState((prev) => {
        if (prev) return freshenPrayer(prev, Date.now() + offsetRef.current);
        const saved = readSnapshot(tv);
        return saved ? freshenPrayer(saved, Date.now()) : prev;
      });
    });
  }, [tv]);

  // Data awal + realtime SSE
  useEffect(() => {
    load();
    if (new URLSearchParams(location.search).get("demo") === "1") return;
    if (!isPreview()) registerScreenWorker();
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let es: EventSource | undefined;
    let stopped = false;
    const params = new URLSearchParams({ tv: String(tv) });
    // Pratinjau di panel admin tidak dihitung sebagai layar TV terhubung.
    if (!isPreview()) {
      params.set("client", screenClientId());
      const key = screenKey(tv);
      if (key) params.set("key", key);
    }
    const connect = () => {
      const source = new EventSource(`/api/stream?${params}`);
      es = source;
      source.addEventListener("hello", () => {
        setStatus("online");
        load();
      });
      source.addEventListener("update", () => {
        clearTimeout(debounce);
        debounce = setTimeout(load, 250);
      });
      source.addEventListener("command", (e) => {
        const data = JSON.parse((e as MessageEvent).data);
        if (data.command === "reload") location.reload();
      });
      source.onerror = () => {
        setStatus("offline");
        // Browser menyambung ulang sendiri hanya bila jaringan putus; respons error menutup EventSource untuk selamanya.
        if (source.readyState !== EventSource.CLOSED || stopped) return;
        clearTimeout(retry);
        retry = setTimeout(connect, STREAM_RETRY_MS);
      };
    };
    connect();
    return () => {
      stopped = true;
      clearTimeout(debounce);
      clearTimeout(retry);
      es?.close();
    };
  }, [load, tv]);

  // Refresh berkala (cuaca, pergantian hari) + reload harian dini hari untuk mencegah memory leak.
  useEffect(() => {
    const startedAt = Date.now();
    let lastDate = witaDateStr(Date.now());
    const iv = setInterval(() => {
      const now = Date.now() + offsetRef.current;
      const date = witaDateStr(now);
      if (date !== lastDate) {
        lastDate = date;
        load();
      }
      const p = witaParts(now);
      if (p.hour === 2 && p.minute === 30 && Date.now() - startedAt > 3_600_000) reloadIfReachable();
    }, 30_000);
    const refresh = setInterval(load, 10 * 60_000);
    return () => {
      clearInterval(iv);
      clearInterval(refresh);
    };
  }, [load]);

  // Layar jangan tidur
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        lock = (await navigator.wakeLock?.request("screen")) ?? null;
      } catch {}
    };
    const onVisible = () => document.visibilityState === "visible" && request();
    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      lock?.release().catch(() => {});
    };
  }, []);

  return { state, status, offset, demoError };
}

/** Muat ulang hanya bila server menjawab; tanpa service worker, muat ulang saat offline berakhir di halaman error. */
function reloadIfReachable() {
  fetch(location.pathname, { method: "HEAD", cache: "no-store" })
    .then((res) => res.ok && location.reload())
    .catch(() => {});
}

/** Waktu sekarang (disinkronkan dengan server), berdetak tiap detik. */
export function useNow(offset: number): number {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now() + offset;
      setNow(t);
      timer = setTimeout(tick, 1000 - (t % 1000) + 5);
    };
    tick();
    return () => clearTimeout(timer);
  }, [offset]);
  return now;
}
