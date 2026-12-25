"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { Card, Pill } from "@/components/admin/ui";
import { nextPrayer } from "@/lib/prayer/schedule";
import { formatClock, formatDuration } from "@/lib/time";
import { PRAYER_KEYS, PRAYER_LABELS, type DayTimes } from "@/lib/types";

type Prayer = { today: DayTimes; tomorrow: DayTimes };

/** Jam yang berdetak tiap detik; mulai dari waktu server agar hasil render server dan browser sama. */
function useNow(serverNow: number): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** Sholat berikutnya dan hitung mundurnya, untuk kepala beranda di layar kecil (di atas kanvas navy). */
export function NextPrayerChip({ prayer, serverNow, className = "" }: { prayer: Prayer; serverNow: number; className?: string }) {
  const now = useNow(serverNow);
  const next = nextPrayer(now, prayer.today, prayer.tomorrow);
  return (
    <p className={`inline-flex w-fit items-center gap-2 text-sm font-semibold text-gold-light ${className}`}>
      <Clock3 className="size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
      <span>
        {PRAYER_LABELS[next.key]} {formatClock(next.at, false)} ·{" "}
        <span className="font-bold tabular-nums">{formatDuration(next.at - now)} lagi</span>
      </span>
    </p>
  );
}

export function PrayerTodayCard({ prayer, serverNow, city }: { prayer: Prayer | null; serverNow: number; city: string }) {
  const now = useNow(serverNow);
  if (!prayer) {
    return (
      <Card title="Jadwal sholat hari ini" note={city}>
        <p className="empty text-sm">Jadwal sholat belum bisa dimuat. Coba muat ulang halaman ini beberapa saat lagi.</p>
      </Card>
    );
  }
  const next = nextPrayer(now, prayer.today, prayer.tomorrow);
  const source = {
    kemenag: "Kemenag RI",
    muhammadiyah: "Muhammadiyah (KHGT)",
    offline: "Perhitungan perkiraan",
    manual: "Jam manual pengurus",
  }[prayer.today.source];
  return (
    <Card title="Jadwal sholat hari ini" note={[city, source].filter(Boolean).join(" · ")}>
      <div className="rounded-[18px] border-[1.5px] border-sand bg-white px-4 py-3.5 text-center">
        <p className="text-sm font-semibold text-ink-soft">
          Menuju {PRAYER_LABELS[next.key]}
          {next.tomorrow ? " besok" : ""} · {formatClock(next.at, false)} WITA
        </p>
        <p className="clock__time mt-1 text-[40px]">{formatDuration(next.at - now)}</p>
      </div>
      <ul className="rows rows--tight mt-2">
        {PRAYER_KEYS.map((key) => {
          const isNext = !next.tomorrow && next.key === key;
          const passed = next.tomorrow || PRAYER_KEYS.indexOf(key) < PRAYER_KEYS.indexOf(next.key);
          return (
            <li key={key} className={`flex items-center justify-between gap-3 ${passed && !isNext ? "text-ink-muted" : ""}`}>
              <span className="flex items-center gap-2 font-semibold">
                {PRAYER_LABELS[key]}
                {isNext && <Pill tone="soon">berikutnya</Pill>}
              </span>
              <span className={`font-display text-lg tabular-nums ${isNext ? "font-semibold text-gold-dark" : "font-medium"}`}>{prayer.today.times[key]}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
