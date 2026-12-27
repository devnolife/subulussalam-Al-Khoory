"use client";

import "@/app/tv.css";
import { useMemo, useState } from "react";
import { khutbahScreen, khutbahState, showsContent } from "@/lib/khutbah";
import { contentAvailability } from "@/lib/playlist";
import { prayerPhase, type PrayerPhase } from "@/lib/prayer/schedule";
import type { DisplayId, DisplayState } from "@/lib/types";
import { Stage, type TvTema } from "./Stage";
import { Home, SideLayout } from "./Chrome";
import { ModuleView, usePlaylist } from "./MainPanel";
import { Ticker } from "./Ticker";
import { EmergencyPanel, PrayerOverlay } from "./PrayerOverlay";
import { Pattern } from "./ornaments";
import { previewJumat, previewModule } from "./screen";
import { useDisplayData, useNow } from "./useDisplayData";

const NORMAL: PrayerPhase = { kind: "normal" };

export function DisplayApp({ tv }: { tv: DisplayId }) {
  const { state, status, offset, demoError } = useDisplayData(tv);
  const now = useNow(offset);

  if (!state || demoError) {
    return (
      <Stage>
        <Pattern />
        <div className="loading">
          <p role={demoError ? "alert" : "status"}>
            {demoError || (status === "offline" ? "Menunggu koneksi ke server…" : "Memuat layar informasi…")}
          </p>
        </div>
      </Stage>
    );
  }
  return <Screen state={state} now={now} offline={status === "offline"} />;
}

function Screen({ state: raw, now, offline }: { state: DisplayState; now: number; offline: boolean }) {
  const [forced] = useState(previewModule);
  const [jumat] = useState(previewJumat);
  // Pratinjau satu slide dari panel (Layout slide) selalu menampilkan slide itu, juga saat waktu sholat atau darurat.
  // Pratinjau Khutbah Jum'at menampilkan bagian khutbah atau sholat Jum'at kapan saja.
  const prayer: PrayerPhase = jumat
    ? { kind: "shalat", prayer: "dzuhur", isJumat: true, khutbah: jumat === "khutbah", endsAt: now + 60 * 60_000 }
    : forced || (raw.demo && (raw.demo.phase === "normal" || raw.demo.phase === "emergency"))
      ? NORMAL
      : prayerPhase(now, raw.prayer.today, raw.settings.prayer, raw.settings.manualPrayer);
  const khutbah = khutbahScreen(prayer, raw);
  // Khutbah bermode slide atau tampilan biasa memakai layar konten, bukan layar khutbah gelap.
  const phase = showsContent(khutbah) ? NORMAL : prayer;
  const minute = Math.floor(now / 60_000);
  const state = useMemo(
    () => (khutbah && showsContent(khutbah) ? khutbahState(raw, khutbah, minute * 60_000) : raw),
    [raw, khutbah, minute],
  );
  const emergency = !forced && !jumat && phase.kind === "normal" && state.settings.emergency.active && !!state.settings.emergency.text;
  const { current, seq, ramadhan } = usePlaylist(state, now, phase.kind !== "normal" || emergency, offline);
  // Tema "bawaan" memakai palet Klasik.
  const tema: TvTema = state.display.theme === "bawaan" ? "klasik" : state.display.theme;

  // Modul hanya dipasang saat terlihat, agar siaran tidak terus bersuara di balik layar sholat.
  let body;
  if (phase.kind !== "normal") {
    body = <PrayerOverlay phase={phase} now={now} state={state} />;
  } else if (emergency) {
    body = (
      <SideLayout state={state} now={now} offline={offline} contentKey="darurat">
        <EmergencyPanel text={state.settings.emergency.text} />
      </SideLayout>
    );
  } else if (!current || current.type === "beranda") {
    body = <Home key={`beranda-${seq}`} state={state} now={now} offline={offline} />;
  } else {
    body = (
      <SideLayout state={state} now={now} offline={offline} contentKey={`${current.type}-${seq}`}>
        {forced === current.type && !contentAvailability(state, now)[current.type] ? (
          <p className="preview-empty">Belum ada data untuk slide ini. Isi datanya di panel pengurus agar slide tampil.</p>
        ) : (
          <ModuleView item={current} state={state} now={now} ramadhan={ramadhan} />
        )}
      </SideLayout>
    );
  }

  return (
    <Stage tema={tema}>
      {phase.kind === "normal" && <Pattern />}
      {body}
      {phase.kind === "normal" && <Ticker state={state} now={now} />}
      {state.demo && phase.kind !== "normal" && <div className="tv-demo">SIMULASI · DATA CONTOH</div>}
    </Stage>
  );
}
