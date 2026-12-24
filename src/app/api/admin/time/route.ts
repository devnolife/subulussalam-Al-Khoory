import { NextResponse } from "next/server";
import { authorize } from "@/lib/api";

/** Jam server (ms) untuk Pengaturan › Jam layar TV; koreksi jam masjid dihitung terhadap jam ini. */
export async function GET() {
  const user = await authorize(null);
  if (user instanceof NextResponse) return user;
  return NextResponse.json({ serverTime: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}