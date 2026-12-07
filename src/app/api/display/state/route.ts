import { NextResponse } from "next/server";
import { getDisplayState } from "@/lib/display-state";
import { handleError, jsonError } from "@/lib/api";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { createDemoState } from "@/lib/demo";
import { resolveKabahLive } from "@/lib/youtube-status";
import { readKhgtCalendar } from "@/lib/khgt";
import { kabahForDisplay } from "@/lib/kabah";
import { parseLayoutParam } from "@/lib/layouts";
import { DEFAULT_DISPLAY_THEME, DISPLAY_THEMES, parseDisplayId } from "@/lib/types";

/**
 * GET /api/display/state?tv=1..3&key=KUNCI (tanpa `tv` = TV 1).
 * `preview=1` dari panel pengurus yang login ikut melihat status siaran kamera tanpa kunci.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("demo") === "1") {
      if (process.env.DEMO_MODE !== "1") {
        return NextResponse.json({ error: "Mode demo tidak aktif" }, { status: 404 });
      }
      const requested = url.searchParams.get("tema") ?? DEFAULT_DISPLAY_THEME;
      const theme = DISPLAY_THEMES.find((t) => t === requested);
      if (!theme) return jsonError("Tema layar tidak dikenal", 400);
      const state = createDemoState(
        Date.now(), url.searchParams.get("module"), url.searchParams.get("phase"), theme,
        parseLayoutParam(url.searchParams.get("layout")),
      );
      state.kabahLive = await resolveKabahLive(state.settings.kabah.links);
      // Simulasi memakai kalender KHGT yang sudah tersimpan bila ada; tanpa database tetap Umm al-Qura.
      state.settings.khgt = await readKhgtCalendar().catch(() => undefined);
      state.settings.kabah = kabahForDisplay(state.settings.kabah, state.kabahLive);
      return NextResponse.json(state, { headers: { "Cache-Control": "no-store" } });
    }
    const tvParam = url.searchParams.get("tv");
    const tv = tvParam === null ? 1 : parseDisplayId(tvParam);
    if (!tv) return jsonError("Layar TV tidak dikenal", 404);
    let trusted = false;
    if (url.searchParams.has("preview")) {
      const user = await currentUser();
      trusted = !!user && (can(user.role, "remote") || can(user.role, "playlist"));
    }
    return NextResponse.json(await getDisplayState(tv, { key: url.searchParams.get("key"), trusted }), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    return handleError(e);
  }
}
