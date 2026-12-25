"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/components/admin/api";
import { buttonClass } from "@/components/admin/classes";
import { Card, LiveDot } from "@/components/admin/ui";
import type { ScreensOverview } from "@/lib/screens";
import { formatClock } from "@/lib/time";
import { MODULE_LABELS, displayLabel } from "@/lib/types";

/** Ringkasan layar TV dan siaran kamera; diperbarui berkala selama beranda terbuka. */
export function ScreensCard({ initial, serverNow }: { initial: ScreensOverview; serverNow: number }) {
  const [data, setData] = useState(initial);
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      api<ScreensOverview>("/api/admin/status")
        .then((next) => {
          setData(next);
          setNow(Date.now());
        })
        .catch(() => {});
    }, 15_000);
    return () => clearInterval(id);
  }, []);

  const online = data.displays.filter((d) => d.connected > 0).length;
  const camera = data.camera;
  return (
    <Card
      title="Layar TV"
      note={`${online} dari ${data.displays.length} layar terhubung`}
      aside={
        <Link href="/admin/remote" className={buttonClass({ size: "sm" })}>
          Remote
        </Link>
      }
    >
      <ul className="rows rows--tight">
        {data.displays.map((d) => {
          const locked = d.override.type && (!d.override.until || d.override.until > now) ? d.override.type : null;
          return (
            <li key={d.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-semibold">{displayLabel(d)}</p>
                <p className="truncate text-[13px] text-ink-muted">
                  {locked
                    ? `Dikunci: ${MODULE_LABELS[locked]}${d.override.until ? ` s/d ${formatClock(d.override.until, false)}` : ""}`
                    : "Mengikuti urutan tampilan"}
                </p>
              </div>
              <LiveDot tone={d.connected ? "on" : "off"} className="shrink-0">
                {d.connected ? (d.connected > 1 ? `${d.connected} perangkat` : "Terhubung") : "Terputus"}
              </LiveDot>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-sand-strong pt-3">
        {camera.live ? (
          <LiveDot>Kamera siaran sejak {formatClock(camera.startedAt, false)}</LiveDot>
        ) : (
          <p className="text-sm text-ink-muted">Kamera tidak siaran</p>
        )}
        <Link href="/admin/kamera" className={buttonClass({ size: "sm", variant: camera.live ? "ghost" : "primary" })}>
          {camera.live ? "Kelola" : "Mulai siaran"}
        </Link>
      </div>
    </Card>
  );
}
