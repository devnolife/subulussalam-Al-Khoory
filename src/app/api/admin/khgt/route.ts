import { NextResponse } from "next/server";
import { authorize, jsonError } from "@/lib/api";
import { audit } from "@/lib/auth";
import { refreshKhgtCalendar } from "@/lib/khgt";

/** POST memperbarui kalender KHGT Muhammadiyah sekarang (tahun Hijriah sebelum, berjalan, dan sesudahnya). */
export async function POST() {
  const user = await authorize("settings");
  if (user instanceof NextResponse) return user;
  try {
    const khgt = await refreshKhgtCalendar({ force: true });
    await audit(user, "settings", "pengaturan", "Memperbarui kalender KHGT Muhammadiyah");
    return NextResponse.json(khgt, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return jsonError(`Kalender KHGT tidak dapat diambil (${(e as Error).message}). Coba lagi nanti.`, 502);
  }
}
