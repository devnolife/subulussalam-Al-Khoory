import { NextResponse } from "next/server";
import { authorize, handleError } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { getDayTimes } from "@/lib/prayer/service";
import { witaDateStr } from "@/lib/time";
import { PRAYER_SOURCES, type PrayerSource } from "@/lib/types";

/**
 * Jadwal otomatis hari ini sebelum koreksi dan jam manual, untuk pratinjau di halaman Jadwal sholat.
 * `?source=` memilih sumber yang belum disimpan (muhammadiyah atau kemenag); tanpa itu dipakai sumber tersimpan.
 */
export async function GET(request: Request) {
  const user = await authorize("settings");
  if (user instanceof NextResponse) return user;
  try {
    const { location, prayer } = await getSettings();
    const requested = new URL(request.url).searchParams.get("source");
    const source = PRAYER_SOURCES.find((s) => s === requested) ?? (prayer.source as PrayerSource);
    const today = await getDayTimes(witaDateStr(Date.now()), location, source);
    return NextResponse.json({ today, city: location.cityName, source }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return handleError(e);
  }
}
