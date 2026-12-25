import { NextResponse } from "next/server";
import { z } from "zod";
import { getSettings, setSetting } from "@/lib/settings";
import { clockNow } from "@/lib/clock";
import { authorize, handleError } from "@/lib/api";
import { audit } from "@/lib/auth";
import { publish } from "@/lib/realtime";
import { clearPrayerCache } from "@/lib/prayer/service";
import { getDisplay, setDisplayOverride } from "@/lib/displays";
import { DISPLAY_IDS, FARDH_KEYS, MODULE_LABELS, MODULE_TYPES, PRAYER_LABELS, displayLabel, parseDisplayId, type DisplayId } from "@/lib/types";

/** Layar tujuan; kosong = semua layar TV. */
const tv = z
  .number()
  .refine((n) => parseDisplayId(n) !== null, "Layar TV tidak dikenal")
  .transform((n) => n as DisplayId)
  .optional();

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reload"), tv }),
  z.object({
    action: z.literal("show"),
    type: z.enum(MODULE_TYPES),
    minutes: z.coerce.number().int().min(0).max(1440).default(0),
    tv,
  }),
  z.object({ action: z.literal("clearShow"), tv }),
  z.object({ action: z.literal("emergency"), text: z.string().trim().min(1).max(500) }),
  z.object({ action: z.literal("clearEmergency") }),
  z.object({ action: z.literal("prayer"), prayer: z.enum(FARDH_KEYS) }),
  z.object({ action: z.literal("clearPrayer") }),
  z.object({ action: z.literal("refreshPrayer") }),
]);

async function targetLabel(id: DisplayId | undefined): Promise<string> {
  if (!id) return "semua layar TV";
  const record = await getDisplay(id);
  return displayLabel(record ?? { id, name: "" });
}

/** Remote cepat dari HP pengurus. */
export async function POST(request: Request) {
  const user = await authorize("remote");
  if (user instanceof NextResponse) return user;
  try {
    const cmd = schema.parse(await request.json());
    const log = (detail: string) => audit(user, "command", cmd.action, detail);
    // Batas waktu dibandingkan dengan jam layar TV, jadi memakai jam masjid (jam server + koreksi Pengaturan).
    const masjidNow = async () => clockNow((await getSettings()).clock);
    let topic = "settings";
    switch (cmd.action) {
      case "reload":
        publish({ type: "command", command: "reload", tv: cmd.tv });
        await log(`Muat ulang ${await targetLabel(cmd.tv)}`);
        return NextResponse.json({ ok: true });
      case "show":
        await setDisplayOverride(cmd.tv ? [cmd.tv] : DISPLAY_IDS, {
          type: cmd.type,
          until: cmd.minutes ? (await masjidNow()) + cmd.minutes * 60_000 : null,
        });
        await log(`Tampilkan ${MODULE_LABELS[cmd.type]} di ${await targetLabel(cmd.tv)}${cmd.minutes ? ` selama ${cmd.minutes} menit` : ""}`);
        topic = "displays";
        break;
      case "clearShow":
        await setDisplayOverride(cmd.tv ? [cmd.tv] : DISPLAY_IDS, { type: null, until: null });
        await log(`Kembali ke urutan tampilan di ${await targetLabel(cmd.tv)}`);
        topic = "displays";
        break;
      case "emergency":
        await setSetting("emergency", { active: true, text: cmd.text });
        await log(`Pesan darurat: ${cmd.text}`);
        break;
      case "clearEmergency":
        await setSetting("emergency", { active: false, text: "" });
        await log("Matikan pesan darurat");
        break;
      case "prayer":
        await setSetting("manualPrayer", { prayer: cmd.prayer, startedAt: await masjidNow() });
        await log(`Mulai layar sholat ${PRAYER_LABELS[cmd.prayer]}`);
        break;
      case "clearPrayer":
        await setSetting("manualPrayer", { prayer: null, startedAt: null });
        await log("Hentikan layar sholat manual");
        break;
      case "refreshPrayer":
        await clearPrayerCache();
        await log("Muat ulang jadwal sholat");
        break;
    }
    publish({ type: "update", topics: [topic] });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
