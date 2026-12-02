import { NextResponse } from "next/server";
import { authorize, handleError } from "@/lib/api";
import { getSettings } from "@/lib/settings";
import { getDayTimes } from "@/lib/prayer/service";
import { witaDateStr } from "@/lib/time";

/** Jadwal otomatis hari ini sebelum koreksi dan jam manual, untuk pratinjau di halaman Jadwal sholat. */
export async function GET() {
  const user = await authorize("settings");
  if (user instanceof NextResponse) return user;
  try {
    const { location } = await getSettings();
    const today = await getDayTimes(witaDateStr(Date.now()), location.kemenagCityId, location.lat, location.lng);
    return NextResponse.json({ today, city: location.cityName }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return handleError(e);
  }
}