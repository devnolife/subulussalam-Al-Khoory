"use client";

import { Fragment, useMemo } from "react";
import type { DisplayState } from "@/lib/types";
import { hijriCalendar } from "@/lib/hijri";
import { upcomingIslamicDays } from "@/lib/islamic-days";
import { witaDateStr, witaToMs } from "@/lib/time";
import { tickerItems } from "@/lib/ticker";

/** Teks berjalan di pita biru bawah; hari besar terdekat ikut tampil dengan warna emas. */
export function Ticker({ state, now }: { state: DisplayState; now: number }) {
  const today = witaDateStr(now);
  const { hijriOffset, hijriMonths, hijriSource, khgt, islamicDays } = state.settings;
  const hidden = islamicDays?.hidden;
  const nearest = useMemo(
    () => upcomingIslamicDays(witaToMs(today, "12:00"), hijriCalendar({ hijriOffset, hijriMonths, hijriSource, khgt }), 1, hidden)[0],
    [today, hijriOffset, hijriMonths, hijriSource, khgt, hidden],
  );

  // Pengumuman di state layar sudah disaring server: hanya yang aktif dan belum lewat tanggalnya.
  const items = tickerItems(state.announcements, state.settings.mosque.name, nearest);

  const chars = items.reduce((sum, item) => sum + item.text.length + 5, 0);
  const duration = Math.max(20, chars * 0.22);
  const run = items.map((item, i) => (
    <Fragment key={i}>
      {i > 0 && <span className="ticker__sep">•</span>}
      <span className={item.highlight ? "ticker__item ticker__item--highlight" : "ticker__item"}>{item.text}</span>
    </Fragment>
  ));

  return (
    <footer className="ticker">
      <div className="ticker__window">
        {/* Dua salinan identik agar geseran -50% berulang tanpa jeda. */}
        <div key={items.map((i) => i.text).join("|")} className="ticker__track" style={{ animationDuration: `${duration}s` }}>
          <div className="ticker__copy">{run}</div>
          <div className="ticker__copy" aria-hidden="true">
            {run}
          </div>
        </div>
      </div>
    </footer>
  );
}
