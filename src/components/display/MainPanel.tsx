"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { DisplayState, DisplayTarawih, ModuleType, PlaylistItem } from "@/lib/types";
import { activeItems, cameraActive, contentAvailability, ramadhanFor, seasonTime } from "@/lib/playlist";
import type { RamadhanView } from "@/lib/ramadhan";
import { CameraPanel } from "./CameraPanel";
import { HariBesarPanel } from "./HariBesarPanel";
import { DonaturPanel, donaturPages } from "./DonaturPanel";
import { KasPanel } from "./KasPanel";
import { PengurusPanel, boardPages } from "./PengurusPanel";
import { RamadhanPanel } from "./RamadhanPanel";
import { youtubeReachable } from "./youtubeApi";
import {
  AyatPanel,
  JumatPanel,
  KabahPanel,
  KajianPanel,
  PengumumanPanel,
  QrisPanel,
  SlidesPanel,
  announcementPages,
  kajianPages,
} from "./Modules";

/** Lama satu putaran modul; modul berhalaman diputar per halaman. */
function itemDuration(item: PlaylistItem, state: DisplayState, now: number): number {
  switch (item.type) {
    case "slides":
      return item.durationSec * Math.max(1, state.slides.length);
    case "pengurus":
      return item.durationSec * boardPages(state);
    case "kajian":
      return item.durationSec * kajianPages(state, now);
    case "donatur":
      return item.durationSec * donaturPages(state);
    case "pengumuman":
      return item.durationSec * announcementPages(state);
    default:
      return item.durationSec;
  }
}

export type PlaylistCursor = {
  current: PlaylistItem | undefined;
  /** Naik setiap kali modul berganti; dipakai sebagai key agar modul dipasang ulang. */
  seq: number;
  ramadhan: RamadhanView<DisplayTarawih> | null;
};

/** startedAt 0 = modul sudah dipilih tetapi waktunya belum mulai dihitung. */
type Cursor = { type: ModuleType | null; startedAt: number; seq: number };

const NO_OVERRIDE = { type: null, until: null };

/**
 * Memutar modul sesuai playlist (urutan, durasi, pin, override admin).
 * Selama `covered` (layar sholat atau pengumuman darurat) rotasi berhenti; setelahnya playlist mulai lagi
 * dari modul pertama dengan durasi penuh, sama seperti saat panel dipasang ulang.
 */
export function usePlaylist(state: DisplayState, now: number, covered: boolean, offline = false): PlaylistCursor {
  // Ketersediaan konten bergantung waktu (kajian lewat, musim Ramadhan), cukup dihitung ulang tiap menit.
  const minute = Math.floor(now / 60_000) * 60_000;
  // Tanpa server atau tanpa YouTube, Live Ka'bah dilewati, juga bila sedang ditahan lewat Remote. Siaran kamera masjid
  // tetap tampil selama server terjangkau.
  const kabahDown = !cameraActive(state) && (offline || !youtubeReachable(minute));
  const availability = useMemo(() => {
    const available = contentAvailability(state, minute);
    if (kabahDown) available.kabah = false;
    return available;
  }, [state, minute, kabahDown]);
  const ramadhan = useMemo(() => ramadhanFor(state, minute), [state, minute]);
  const override = kabahDown && state.display.override.type === "kabah" ? NO_OVERRIDE : state.display.override;
  const overrideActive = !!override.type && (!override.until || override.until > now);
  const focus = cameraActive(state) && state.display.cameraMode === "focus";
  const items = useMemo(
    () => activeItems(state.playlist, availability, override, now, focus),
    // overrideActive memicu hitung ulang saat override kedaluwarsa
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.playlist, availability, override, overrideActive, focus],
  );
  const [cursor, setCursor] = useState<Cursor>({ type: null, startedAt: 0, seq: 0 });
  const [wasCovered, setWasCovered] = useState(covered);
  if (covered !== wasCovered) {
    setWasCovered(covered);
    if (!covered) setCursor((c) => ({ type: items[0]?.type ?? null, startedAt: 0, seq: c.seq + 1 }));
  }
  const latest = useRef({ items, state, covered });
  useEffect(() => {
    latest.current = { items, state, covered };
  }, [items, state, covered]);

  useEffect(() => {
    const iv = setInterval(() => {
      const { items, state, covered } = latest.current;
      if (covered) return;
      setCursor((c) => {
        const t = Date.now();
        const idx = items.findIndex((i) => i.type === c.type);
        if (idx === -1) return items[0] ? { type: items[0].type, startedAt: t, seq: c.seq + 1 } : c;
        if (!c.startedAt) return { ...c, startedAt: t };
        if (items.length > 1 && t - c.startedAt >= itemDuration(items[idx], state, t) * 1000) {
          return { type: items[(idx + 1) % items.length].type, startedAt: t, seq: c.seq + 1 };
        }
        return c;
      });
    }, 500);
    return () => clearInterval(iv);
  }, []);

  return { current: items.find((i) => i.type === cursor.type) ?? items[0], seq: cursor.seq, ramadhan };
}

/** Isi panel konten untuk satu modul. Beranda tidak lewat sini karena memakai tata letak sendiri. */
export function ModuleView({
  item,
  state,
  now,
  ramadhan,
}: {
  item: PlaylistItem;
  state: DisplayState;
  now: number;
  ramadhan: RamadhanView<DisplayTarawih> | null;
}) {
  switch (item.type) {
    case "kabah":
      // Selama siaran kamera masjid, slot Live Ka'bah menampilkan kamera.
      return state.camera && cameraActive(state) ? (
        <CameraPanel key={state.camera.session} state={state} camera={state.camera} />
      ) : (
        <KabahPanel state={state} />
      );
    case "slides":
      return <SlidesPanel state={state} perSlideSec={item.durationSec} />;
    case "kajian":
      return <KajianPanel state={state} now={now} perPageSec={item.durationSec} />;
    case "jumat":
      return <JumatPanel state={state} now={now} />;
    case "kas":
      return <KasPanel state={state} />;
    case "ayat":
      return <AyatPanel state={state} />;
    case "qris":
      return <QrisPanel state={state} />;
    case "pengumuman":
      return <PengumumanPanel state={state} perPageSec={item.durationSec} />;
    case "haribesar":
      return <HariBesarPanel state={state} now={now} />;
    case "donatur":
      return <DonaturPanel state={state} perPageSec={item.durationSec} />;
    case "pengurus":
      return <PengurusPanel state={state} perPageSec={item.durationSec} />;
    case "ramadhan":
      return <RamadhanPanel view={ramadhan} now={seasonTime(state, now)} layout={state.display.layouts.ramadhan} />;
    case "beranda":
      return null;
  }
}
