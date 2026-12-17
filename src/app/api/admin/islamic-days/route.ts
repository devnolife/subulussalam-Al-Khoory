import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize, handleError } from "@/lib/api";
import { audit } from "@/lib/auth";
import { ISLAMIC_DAYS, normalizeHiddenDays } from "@/lib/islamic-days";
import { publish } from "@/lib/realtime";
import { getSettings, setSetting } from "@/lib/settings";

const KEYS = ISLAMIC_DAYS.map((d) => d.key) as [string, ...string[]];
const Body = z.object({ hidden: z.array(z.enum(KEYS, { error: "Hari besar tidak dikenal" })).max(KEYS.length) });

/**
 * PUT /api/admin/islamic-days: hari besar Islam yang disembunyikan dari layar TV (Konten › Hari besar Islam).
 * Izin `content`, sama dengan konten layar lain, jadi akun Konten bisa mengaturnya tanpa akses Pengaturan.
 */
export async function PUT(request: Request) {
  const user = await authorize("content");
  if (user instanceof NextResponse) return user;
  try {
    const hidden = normalizeHiddenDays(Body.parse(await request.json()).hidden);
    const before = (await getSettings()).islamicDays.hidden;
    await setSetting("islamicDays", { hidden });
    publish({ type: "update", topics: ["settings"] });
    if ([...before].sort().join() !== [...hidden].sort().join()) {
      const shown = ISLAMIC_DAYS.length - hidden.length;
      await audit(user, "settings", "pengaturan", `Mengubah hari besar Islam di layar: ${shown} dari ${ISLAMIC_DAYS.length} tampil`);
    }
    return NextResponse.json({ hidden });
  } catch (e) {
    return handleError(e);
  }
}
