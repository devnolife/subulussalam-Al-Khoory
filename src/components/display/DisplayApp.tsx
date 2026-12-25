"use client";

import "@/app/tv.css";
import { useState } from "react";
import { contentAvailability } from "@/lib/playlist";
import { prayerPhase } from "@/lib/prayer/schedule";
import type { DisplayId, DisplayState } from "@/lib/types";
import { Stage, type TvTema } from "./Stage";
import { Home, SideLayout } from "./Chrome";
import { ModuleView, usePlaylist } from "./MainPanel";
import { Ticker } from "./Ticker";
import { EmergencyPanel, PrayerOverlay } from "./PrayerOverlay";
import { Pattern } from "./ornaments";
import { previewModule } from "./screen";
import { useDisplayData, useNow } from "./useDisplayData";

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

function Screen({ state, now, offline }: { state: DisplayState; now: number; offline: boolean }) {
  const [forced] = useState(previewModule);
  // Pratinjau satu slide dari panel (Layout slide) selalu menampilkan slide itu, juga saat waktu sholat atau darurat.
  const phase =
    forced || (state.demo && (state.demo.phase === "normal" || state.demo.phase === "emergency"))
      ? { kind: "normal" as const }
      : prayerPhase(now, state.prayer.today, state.settings.prayer, state.settings.manualPrayer);
  const emergency = !forced && phase.kind === "normal" && state.settings.emergency.active && !!state.settings.emergency.text;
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
