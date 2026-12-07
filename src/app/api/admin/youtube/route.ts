import { NextResponse } from "next/server";
import { authorize, handleError, jsonError } from "@/lib/api";
import { parseYouTube } from "@/lib/youtube";
import { youtubeStatus } from "@/lib/youtube-status";

/** GET ?url=… memeriksa apakah link YouTube di Pengaturan › Live Ka'bah bisa diputar layar TV. */
export async function GET(request: Request) {
  const user = await authorize("settings");
  if (user instanceof NextResponse) return user;
  try {
    const link = parseYouTube(new URL(request.url).searchParams.get("url")?.slice(0, 300) ?? "");
    if (!link) return jsonError("Bukan link YouTube yang dikenali", 400);
    return NextResponse.json({ kind: link.kind, ...(await youtubeStatus(link)) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return handleError(e);
  }
}
