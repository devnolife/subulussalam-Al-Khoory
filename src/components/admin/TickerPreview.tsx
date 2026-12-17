"use client";

import { Fragment, useMemo, useState } from "react";
import { upcomingIslamicDays } from "@/lib/islamic-days";
import { isAnnouncementLive, tickerItems } from "@/lib/ticker";
import { witaDateStr, witaToMs } from "@/lib/time";
import type { Announcement } from "@/lib/types";
import { useMosqueName, usePanelCalendar, usePanelHiddenDays } from "./AdminUser";
import { Card, LiveDot } from "./ui";

/** Pratinjau teks berjalan (design-new.md §13.20), isinya sama dengan pita bawah layar TV. */
export function TickerPreview({ announcements }: { announcements: Announcement[] }) {
  const mosqueName = useMosqueName();
  const calendar = usePanelCalendar();
  const hidden = usePanelHiddenDays();
  const [today] = useState(() => witaDateStr(Date.now()));
  const nearest = useMemo(() => upcomingIslamicDays(witaToMs(today, "12:00"), calendar, 1, hidden)[0], [today, calendar, hidden]);
  const live = announcements.filter((a) => isAnnouncementLive(a, today));
  const items = tickerItems(live, mosqueName, nearest);
  const usingDefault = !live.some((a) => a.showTicker);
  const chars = items.reduce((sum, item) => sum + item.text.length, 0);
  const run = items.map((item, i) => (
    <Fragment key={i}>
      {i > 0 && <span className="ticker__sep">•</span>}
      <span className={item.highlight ? "ticker__hl" : undefined}>{item.text}</span>
    </Fragment>
  ));

  return (
    <Card
      title="Tampilan di layar"
      aside={<LiveDot>Pratinjau</LiveDot>}
      note={
        usingDefault
          ? "Belum ada pengumuman aktif untuk running text, jadi layar menampilkan kalimat bawaan. Hari besar terdekat selalu ikut tampil."
          : "Pengumuman aktif bertanda running text, lalu hari besar terdekat."
      }
    >
      <div className="ticker">
        <div className="ticker__window">
          {/* Dua salinan identik agar geseran -50% berulang tanpa jeda. */}
          <div
            key={items.map((i) => i.text).join("|")}
            className="ticker__track"
            style={{ "--dur": `${Math.max(16, chars / 5)}s` } as React.CSSProperties}
          >
            <div className="ticker__copy">{run}</div>
            <div className="ticker__copy" aria-hidden="true">
              {run}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
